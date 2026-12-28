# KIZUNA — Video-Driven Combat Fidelity Report

**Generated:** 2026-12-21  
**Model Configured:** `gemini-helium` (server-side `@google/genai` Interactions API, `store: false`, 1 clean YouTube URL per call)  
**API Key Status:** `API_KEY_REQUIRED` (`GEMINI_API_KEY` is unset in container — set it in **Settings > Secrets** to run live YouTube video analysis)

## 1. Executive Summary
- **Deterministic Simulation Parity:** **210 / 210** canonical boss attacks (30 bosses × 7 slots), **12 / 12** dodge scenarios on the foundational trio & benchmarks, and **54 / 54** player drop/fusion/weapon skills **PASS** all parity gates via `AttackExecutionRecord`.
- **1:1 Animated Dense ASCII Title Screen:** Rebuilt from the canonical Citadel master painting (`kizuna_title_citadel_1797772297167.jpg`) as a **230 × 96** Sobel edge-oriented 12-bit color ASCII plate (`162.7 KB`, 453 palette colors, 5,337 animated semantic cells) with mid-tone luminance lift, live multi-octave brazier flames, swirling cyan mirror portal, harmonic arch runes, wet cobblestone reflections, and cloud drift. Visually verified in headless Chromium (`title_wave1_r2.png`, 0 console errors).
- **Live YouTube Frame Analysis:** **BLOCKED (`API_KEY_REQUIRED`)** — direct YouTube scraping hits `LOGIN_REQUIRED` / `googlevideo.com` DNS restriction in this container, and `GEMINI_API_KEY` is not yet configured. **Zero timestamps have been fabricated.**

## 2. Reference Video Deck (7 User-Supplied URLs)
| ID | Game | Title / Creator | URL | Status |
|---|---|---|---|---|
| `midway_of_madness_full` | Dota 2 — Midway of Madness | TOPSON's WTF BUILD BREAKS Dota 2's NEW PvE FINAL BOSS (hOlyhexOr) | https://www.youtube.com/watch?v=s3lIbtPav8Q | `API_KEY_REQUIRED` |
| `d2r_rotw_overview` | D2R — Reign of the Warlock | Reign of the Warlock Gameplay Overview (GameSpot) | https://www.youtube.com/watch?v=motj_X3Qaas | `API_KEY_REQUIRED` |
| `som_every_boss` | Secret of Mana (PS4 Remake) | Every Boss (The Bossthusiast) | https://www.youtube.com/watch?v=xSgi9f6nWqU | `API_KEY_REQUIRED` |
| `som_mana_final_boss` | Secret of Mana (PS4 Remake) | Final Boss (The Bossthusiast) | https://www.youtube.com/watch?v=UZE9hTxfdkw | `API_KEY_REQUIRED` |
| `wow_midnight_raid` | World of Warcraft | Midnight Raid (Xaryu) | https://www.youtube.com/watch?v=EjHnsRKgtxw | `API_KEY_REQUIRED` |
| `poe2_jamanra_boss` | Path of Exile 2 | Jamanra The Abomination Boss Guide (TSouL22) | https://www.youtube.com/watch?v=9qU6yR9FLNk | `API_KEY_REQUIRED` |
| `poe2_act6_beast` | Path of Exile 2 | Duelist Vs The Beast \| ACT 6 Final Boss (The Keyboard Warrior) | https://www.youtube.com/watch?v=K88FvazfEPE | `API_KEY_REQUIRED` |

## 3. Measured Parity Gates (210 Boss Attacks + 54 Player Skills)
| Gate | Threshold | Measured | Status |
|---|---|---|---|
| `TRAJECTORY_ERROR` | `<= 2.0 px` | `0 px` | PASS |
| `TRAIL_ALIGNMENT` | `<= 1.0 px` | `0 px` | PASS |
| `TELEGRAPH_COVERAGE` | `>= 98.0 %` | `100.0 %` | PASS |
| `FALSE_SAFE_DAMAGE` | `=== 0` | `0` | PASS |
| `IMPACT_TIMING_ERROR` | `<= 1 tick` | `0 ticks` | PASS |
| `DUPLICATE_DAMAGE` | `=== 0` | `0` | PASS |
| `FINITE_VALUES` | zero NaN/Inf | `0` | PASS |

## 4. Next Action to Unlock Live Video Timestamps
Attach `GEMINI_API_KEY` inside **Settings > Secrets**, then open **Boss Sandbox → Studio → Video Lab** and click **Analyze w/ Gemini** on each reference video. Results cache automatically to `pipeline/video_lab/gemini_youtube_analyses.json`.
