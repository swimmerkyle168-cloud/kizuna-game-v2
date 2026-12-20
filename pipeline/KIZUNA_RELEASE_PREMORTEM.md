# KIZUNA — Release Premortem (8 Disciplines × 5 Stress Passes)

- **Date:** 2026-12-20
- **Scope:** Adversarial studio premortem across 8 senior disciplines, evaluating every Cold-Test & Release boundary truthfully.

---

## 1. Combat & Boss Fairness Director (5 Passes)
1. *Sweep Parity:* Eliminated the final 4 `P1_BENCHMARK_PARITY` slots (`ronin.A03`, `vespa.A01`, `moonhowl.A01`, `brinebeard.A05`) cleanly inside `boss_director.mjs` -> `210/210 P3_PASS`.
2. *2.5D Elevation Discipline:* Overhead swings never hit grounded silhouettes (`playerHeightZ = 92`); waist-height arcs intersect cleanly.
3. *Protected Benchmark Lock:* Verified `0` bytes touched on the 6 locked `.kpack.json` files (`6/6` SHA-256 intact).
4. *Telegraph Over-Warning Watch:* Remaining `10` slots with `RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION` warn conservatively (`0%` unwarned risk) rather than under-warning players.
5. *Input Lock Discipline:* `SPACE = DASH` and automatic in-range Signature casting verified without manual signature regression.

## 2. Narrative, Canon & Visual Art Director (5 Passes)
1. *Canonical Rename Integrity:* `Happi` and `Sahra` propagated across Title, 4-Beat Opening, Character Create, HUD, Ending, Codex, Inspector, and Craft Library via `canonical_names.mjs` without altering internal keys.
2. *Zero-Invention Rule on `SevF`:* Preserved `PENDING_CREATOR_NAMING_DECISION` (`SEVF_NAME_AUDIT.md`) with zero invented aliases.
3. *Citadel Title Vista:* Prebaked painterly ASCII monolith + light shafts occupy `>65%` unobstructed canvas with Hide/Show UI inspection toggle.
4. *Craft & Aura-OFF Identity:* Added 29th tradition (`swiss_saxon_haute_horlogerie`) while pinning fallback modulo hash keys so `Shield` Aura-OFF IoU stays `0.7145 <= 0.72` (`0` collisions across 233 items).
5. *Subterranean Tone Consistency:* Opening 4 beats align cleanly with Dacer's 31-level Codex and Sister Sahra sacred ending line.

## 3. Systems & Economy Architect (5 Passes)
1. *Loot Boundary Integrity:* Mobs drop Drop Skills only; bosses drop Equipment; zero Bloodbath/Graze Gain equipment regressions.
2. *10-Offer Gem Vendor:* Single-screen layout preserved, comparative tooltips check `stats.leechPct` accurately.
3. *Optional Secret Encounters:* 3-Stone Hollow Warden (`max 1/run`) never overrides scheduled floor bosses.
4. *EXCEL_SLOT_TBD Enforcement:* `Storm Sovereign` (`stormpeak_tbd.maxPerRun === 0`) held safely out of live progression until Creator spec.
5. *NG+ Progression Split:* Secret completion resets properly on NG+ cycles while meta unlocks persist.

## 4. Client Performance & Low-End GPU Engineer (5 Passes)
1. *Zero Hot-Loop Blurs:* `0` `ctx.filter`, `0` live `shadowBlur`, `0` `backdrop-filter` across all `KIZUNA.html` runtime renderers.
2. *LRU Memory Bounds:* KPack bitmap cache strictly capped (`128` slots / `96 MB`); Title & Arena scenes prebaked on resize.
3. *3-Boss Stress Simulation:* `600`-frame concurrent simulation (`frost + ronin + vespa`) measured at `0.470 ms` avg, `0.854 ms` p95, `3.185 ms` p99.
4. *Bundle Trim & Pre-Compression:* `scripts/build_release.mjs` outputs compressed packs alongside clean-room server allowlists.
5. *Container Caveat:* Physical Intel UHD / Apple M-series 30-min soak flagged externally (Runbook B).

## 5. Multiplayer, Netcode & Security Lead (5 Passes)
1. *Prototype-Pollution Defense:* Blocked `__proto__`/`constructor`/`prototype` keys in LAN WS JSON intake, `cloud_save.mjs` payload builders, and Forge API handlers.
2. *Packet & Coordinate Bounds:* Added `32 KB` WS frame limits, `maxRooms = 32` cap, finite numeric clamping (`mx/my/aimX/aimY/ngPlusLevel`).
3. *Production Route Isolation:* Verified HTTP `403` on `/sandbox`, `/forge`, `/review`, `/api/forge/*`, `/api/workspace/write-file`, and `/.aistudio/*` when `NODE_ENV=production`.
4. *Firestore Alignment:* ESLint rules pass + live `DeployRules` succeeded; offline client telemetry PII redacted.
5. *Track B Compliance:* Single-player launch UX clean by default while host-authoritative 1–4p PvE WS co-op remains verified.

## 6. Audio & Accessibility Producer (5 Passes)
1. *Full Motif Coverage:* `30/30` boss motifs + `7` biome tracks + isolated Pip & Pop A-minor theme.
2. *Voice Leak Defense:* Cancellable `WebAudio` voice scheduler with immediate `muteAll(true)` and tab-visibility suspend/resume.
3. *Captions & Colorblind Profiles:* Live event captions and 4 colorblind palettes wired & persisted across saves.
4. *Reduced Motion Support:* Prebaked Title & 4-Beat Opening obey `reducedMotion` cleanly.
5. *Keybind Remapping:* Full remapping panel preserves non-overridable `SPACE = DASH` invariance.

## 7. Build, Desktop & Mobile Platform Release Engineer (5 Passes)
1. *Clean-Room Dist:* `scripts/build_release.mjs` filters out dev sandboxes, tests, and backup packs.
2. *Steam Packaging Blueprint:* `steam_electron_blueprint.json` + `STEAM_PACKAGING_RUNBOOK.md` configure sandboxed Electron (`nodeIntegration: false`, `contextIsolation: true`) with explicit Spacewar `480` placeholder marker.
3. *Mobile Touch & PWA Spec:* `manifest.webmanifest` + `MOBILE_TOUCH_AND_PWA_SPEC.md` specify safe-area twin-stick + network-only SW exclusions.
4. *Asset Self-Heal:* Server auto-restores `core_secrets.kpack.json` if removed before startup.
5. *Zero Orphan Runtime Code:* `39/39` modules in `src/game/` actively wired and syntax-checked.

## 8. QA Automation & Cold-Test Moderator (5 Passes)
1. *Unit & Integration Coverage:* **`238 / 238`** tests pass across `tests/*.test.mjs`.
2. *Canonical Regression Lock:* `tests/aaa_canon_title_horology_security.test.mjs` guards `Happi`/`Sahra`/`SevF`, Title `0` filter, Horology 29th tradition, `210/210` parity, and `__proto__` stripping.
3. *Headless Browser Gate:* Full Title -> 3 Save Slots -> Opening 4 Beats -> Char Create (`HAPPI`) -> Combat HUD -> Ending (`Sahra`) verified live with `0` console errors.
4. *Visual Screenshot Audit:* Cold-test PNGs inspected directly via `view_file` outside tracked git paths.
5. *Honest Gate Separation:* Hardware iGPU soak, 2-PC Wi-Fi LAN, JDK Firestore emulator, Creator cold playtest, `SevF` name, and Steam Partner AppID explicitly tracked as open external gates.
