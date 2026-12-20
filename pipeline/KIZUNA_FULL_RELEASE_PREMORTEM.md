# KIZUNA Complete Edition — 30-Scenario Release Premortem

**Date:** 2026-12-20  
Assume KIZUNA launched today and suffered a serious failure. Ranked by combined launch risk (`Severity × Likelihood`).

| # | Failure Scenario | Root Cause | Evidence | Impact | Lik. | Sev. | Detection | Prevention / Mitigation | Recovery | CMP |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Players bounce in Wave 1–3 ("feels unfair/flat") | Zero real human playtests | `HUMAN_EXPERIENCE_PREMORTEM_100RUN.md` | High churn | High | Crit | Playtest survey | Run 5–10 human playtests + tune | Hot-tune constants | CMP-25 |
| 2 | Laptops drop below 60 FPS on Wave 10+ | Software Skia != real iGPU | Wave 10 cold spike `2,730 ms` CPU | Stutter/deaths | Med | High | `F3` HUD p95 | 15-min iGPU soak; cap sync rasters | Lower raster cap | CMP-18 |
| 3 | Unrecoverable bad edit wipes working state | No `.git` repo (`NO_GIT_REPO`) | Verified absent | Lost milestone | High | Crit | Missing `.git` | Init `.git` + baseline commit/tag | Restore `dist/`/locks | CMP-20 |
| 4 | Web players abandon slow initial download | `351.9 MB` packs / `524 MB` `dist/` | `pack_manifest.json` | High bounce | High | High | Network waterfall | Lazy per-wave CDN + brotli/gzip | Serve slim pack tier | CMP-20 |
| 5 | Real Wi-Fi LAN rubber-bands or disconnects | Loopback-only test | `LAN_VERIFICATION_REPORT.md` | Broken co-op | Med | High | 2-PC soak | Physical Wi-Fi test + jitter buffer | Fall back to SP v1.0 | CMP-17 |
| 6 | Cloud save rejects edge-case live player write | JDK emulator unrun in container | Java absent | Lost cloud save | Low | High | Firestore errors | Run 16-case JDK emulator externally | Keep local v3 backup | CMP-02 |
| 7 | Protected benchmark boss feels "unwarned" to new players | `RC_B:19` locked benchmark slots | Parity audit JSON | Frustration | Med | High | Playtest deaths | Add optional visual hint toggle (don't edit pack) | Creator waiver/edit | CMP-13 |
| 8 | Players hit undefined Storm Sovereign placeholder | `EXCEL_SLOT_TBD` still held | Checkpoint JSON | Unfinished feel | Med | High | Wave audit | Creator defines boss or cleanly gates slot | Skip slot in v1.0 | CMP-14 |
| 9 | Unintended edit corrupts locked benchmark art | Manual edits bypass workflow | 6/6 locks intact | Regressed art | Low | High | Lock test | Enforce `protected_baseline_lock.test.mjs` | Restore from backup | CMP-01 |
| 10 | Safari/Firefox Canvas2D font metrics shift ASCII art | Chromium-only testing | QC report | Misaligned sprites | Med | Med | Cross-browser QA | Test FF/Safari before v1.0 | Monospace metric fallback | CMP-25 |
| 11 | Wave 31 Pip & Pop overwhelm single-player dodge lane | Heavy dual-boss VFX | Not GPU-soaked | Unfair wipe | Med | Med | Playtest replays | Verify coordinator gap visually | Tune attack overlap CD | CMP-13 |
| 12 | Inventory drag-and-drop glitches on touch/trackpad | Unit-only DnD verification | `verified_p0_p1_tracks` | Unusable gear UI | Med | Med | Live browser test | Keep click/keyboard (`E`/`U`/`I`/`P`) parity | Patch drag ghost | CMP-15 |
| 13 | Private/incognito tab drops local save silently | `localStorage` quota/block | No incognito test | Lost run | Low | Med | Catch quota err | Toast warning when storage blocked | Export JSON save | CMP-02 |
| 14 | Dev tools / write APIs accidentally exposed in prod | Misconfigured `NODE_ENV` | `server.js` prod 403 | Security breach | Low | Crit | Prod route probe | Default-deny unless `KIZUNA_ALLOW_DEV_TOOLS=1` | Kill process, fix env | CMP-02 |
| 15 | Audio clips or fatigues over 45-min run | Zero human speaker mix pass | `CMP-06` unit only | Player mutes game | Med | Med | Playtest ears | Tune master limiter + duckGain | Add SFX slider tweaks | CMP-06 |
| 16 | Players miss Hollow Warden 3-stone secret forever | Subtle Tristram-style trigger | No human runs | Hidden content | Med | Low | Telemetry | Subtle FTUE/lore clue (already hinted) | Adjust dialogue cue | CMP-14 |
| 17 | Standalone Sandbox confuses new dev with 404s | Pruned `/models/export/*.json` | Chromium log | Slow onboarding | High | Low | Console log | Documented in `DEBUGGING.md`; stub in dev | Dev-only mock route | CMP-22 |
| 18 | Regression introduced inside 3,660-LOC `boss_director.mjs` | Monolith file size | LOC audit | Broken boss wave | Med | High | `test:all` | Split per rotation after v1.0 | Revert via git | Arch |
| 19 | Gamepad players trapped in modal dialogs | Hardware gamepad untested | `CMP-16` pending | Softlock | Med | Med | Controller test | Audit focus trap across all modals | Bind B/Back = Escape | CMP-16 |
| 20 | Colorblind players struggle with elemental telegraphs | Palette reliance | `CMP-16` partial | Unfair hits | Med | Med | Colorblind sim | Shape-distinct telegraph glyphs | Add high-contrast mode | CMP-16 |
| 21 | Players think `F3` profiler HUD is cheating/debug junk | Key conflict | `KIZUNA.html` | UI clutter | Low | Low | Default OFF | Keep default OFF; non-mutating | Rebind to dev-only | CMP-18 |
| 22 | NG+ fails to re-trigger secrets after update | Save schema drift | `v3` split tested | Replay bug | Low | Med | `save_codex` test | `boundary_schemas.mjs` `saveData` check | Migration bump | CMP-14 |
| 23 | Gem Vendor snowballs economy too fast | No human econ curve | 20/20 functional only | Trivial late game | Med | Med | Run telemetry | Tune wave-scaled restock costs | Adjust gold curve | CMP-15 |
| 24 | Cold CDN deploy serves uncompressed JSON | Hosting headers unset | `dist/` has `.gz` | Slow loads | Med | High | `curl -H` check | Configure Content-Encoding gzip/br | Fix CDN rules | CMP-20 |
| 25 | `boss_ronin` / melee feel drifts during refactor | Shared curve edits | Consolidation test | Sluggish combat | Low | High | Replay + parity | Keep `architecture_boundaries_and_schemas.test.mjs` | Rollback commit | CMP-12 |
| 26 | Mobile browser users open desktop-tuned game | No touch controls | Desktop viewport | Broken UX | Med | Low | UA check | Show clear desktop-recommended notice | Gate touch message | CMP-15 |
| 27 | `server.js` `ws` LAN hub DoS via malformed packets | Malformed JSON/NaN | Guarded by schema | Host crash | Low | High | Fuzz test | `lanMessage` validation + try/catch | Rate-limit socket | CMP-17 |
| 28 | Playtesters can't report bugs with repro seeds | No one-click bug bundle | Missing helper | Unactionable bugs | Med | Med | Playtest friction | Share `seedId` + `replayHash` from `F3` | Add copy-seed button | CMP-25 |
| 29 | Creator accidentally breaks live parity via stale Sandbox doc | Outdated `README` | Fixed today | Confusion | Low | Med | Doc check | Canonical `docs/` updated 2026-12-20 | Update doc on PR | CMP-20 |
| 30 | Release ships without explicit `CG-05` Creator sign-off | Confusing test counts w/ done | 221+ tests passing | Unapproved launch | Med | Crit | Worklist gate | Keep `CG-05` explicit until Creator signs | Hold public deploy | CMP-21 |
