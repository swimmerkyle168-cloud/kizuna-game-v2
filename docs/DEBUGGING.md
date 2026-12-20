# Debugging KIZUNA

## Built-In Runtime Diagnostics

| Tool | Activation | What It Shows |
| --- | --- | --- |
| Frame Profiler & Animation Insights HUD | Press `F3` in `KIZUNA.html` (default OFF) | 120-frame avg / p50 / p95 / p99 ms, bottleneck stage, active pooled projectiles, bitmap cache bytes/count, live hero/boss animation state |
| Programmatic Inspection | `window.__KIZUNA_LEAN_API__` | `toggleProfilerHud()`, `getAnimationInsights()`, replay hash, wave/state hooks |
| Developer Tools Menu | Load `KIZUNA.html?dev=1` (dev mode only) | Quick jumps to 5 benchmark bosses, studio routes, and hull toggle |
| Spatial Hull Overlay | Press `H` (in dev mode) | Live swept melee capsules, telegraph rings, and `heightZ` bands |
| Sandbox Animation Insights | Click **Insights** (`#cmp22InsightsBtn`) in `KIZUNA_CREATOR_SANDBOX.html` | 16-frame Unreal-style clip phase, weapon socket, secondary spring, and visual-only hitstop trace |
| Cold Review Parity Deck | Open `/KIZUNA_COLD_REVIEW.html#combat-calibration` | Roster parity metrics, CG-01..CG-04 rulings, and audio pack status |

## Reproducing Bugs Deterministically

1. Record the `seedId` and `replayHash` from the `F3` overlay or test output.
2. Boot `http://127.0.0.1:3000/KIZUNA.html?dev=1&autostart=1&seedId=<seed>`.
3. Run bounded Chromium automation via `scripts/tools/run_playwright_bounded.mjs` so browser processes always close cleanly inside the single-browser lock.

## Common Gotchas

- **Expected Sandbox 404s:** Standalone `KIZUNA_CREATOR_SANDBOX.html` requests legacy `/models/export/*.json` files that were pruned after `.kpack` migration. Live `KIZUNA.html` has **0** 404s.
- **No `.git` repo (`NO_GIT_REPO`):** Cannot run `git diff` or `git checkout`. Check backups in `pipeline/approved_protected_locks.json`, `pipeline/approved_boss_baselines.json`, and `pipeline/ARCHIVE_MANIFEST.json`.
- **Production Route 403s:** Studio routes (`/sandbox`, `/forge`, `/review`, `/api/workspace/files`, `/api/pipeline/*`, `/api/forge/characters*`) intentionally return HTTP `403` when `NODE_ENV=production` unless `KIZUNA_ALLOW_DEV_TOOLS=1`.
