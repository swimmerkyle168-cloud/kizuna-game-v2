# KIZUNA 100-Run Player-Driven Browser QC Report

**Date:** 2026-12-20  
**Environment:** Headless Chromium (`playwright-cli`) against `http://localhost:3000/KIZUNA.html?dev=1`

## Summary Results (After Fixes & Regression Retests)
| Category | Runs | Pass | Fail | Key Notes |
| --- | ---: | ---: | ---: | --- |
| Descent (`sev` & `sevf`, curated + random seeds, Waves 1–31 + NG+1, melee + Kirby-64 drop-skill combos) | 40 | 40 | 0 | Worst frame **`41.9 ms`** (`< 50 ms`), 0 NaN positions, 0 console/page errors |
| Front-End & Menu Torture (Title, Settings, Manual, Codex masking, Review Tier ROT1/ROT2/NG+, Save Slots, Opening Beat, Dev Tools) | 30 | 30 | 0 | All `Escape` returns verified back to `title` |
| Shop & Economy (10 Gem Vendor offers, zero Reroll Bands, wave-scaled paid restock, purchase deductions) | 20 | 20 | 0 | Exact gold deduction verified across waves 1–16 and NG+1 |
| LAN Co-op UI (Title modal open, room code input, Escape dismissal, live URL hint) | 10 | 10 | 0 | Visually verified modal open & clean `Escape` close |
| **Total** | **100** | **100** | **0** | **0 console errors, 0 page errors** |

## Real Bugs Found & Fixed During Live Browser QC
1. **LAN Co-op Modal Was Completely Invisible (`KIZUNA.html`):**
   - Root cause: `initLanLobbyUi()` toggled `.active` on `#screen-lan`, but stylesheet had no `.overlay.active { display: flex; }` rule — clicking `LAN CO-OP (1–4)` did nothing visually.
   - Fix: Added `.overlay.active { display: flex; z-index: 50; }`. Verified across `10/10` regression runs and screenshot inspection.
2. **LAN Co-op Modal Trapped Focus on `Escape` (`KIZUNA.html`):**
   - Root cause: Global `keydown` handler did not check `#screen-lan.active`.
   - Fix: Added `Escape` dismissal for `#screen-lan` before game handlers. Verified across `10/10` regression runs.
3. **Title → Settings / Manual / Review → `Escape` Dropped Player Into `playing` State (`KIZUNA.html`):**
   - Root cause: Background attract/prewarm simulation sets `combat` non-null on Title, so `if (gameState === 'paused' && combat) setScreenState('playing')` bypassed Title return.
   - Fix: Added `pausedReturnState` tracking in `openPauseTab`, `Escape` handler, and Resume buttons. Verified across `30/30` menu regression runs.
4. **Opening Cinematic ASCII Emblem Distorted (`KIZUNA.html`):**
   - Root cause: `text-align: center` on `<pre id="opening-ascii-art">` broke leading-space line symmetry.
   - Fix: Changed to `display: block; width: fit-content; margin: 0 auto 10px; text-align: left; white-space: pre;`. Visually inspected and verified in menu runs.

## Explicitly Unverified Items
- **Real Hardware GPU Frame Times:** **`unverified`** (headless Chromium SwiftShader only).
- **Physical Two-Machine LAN Session:** **`unverified`** (UI modal & single-machine WebSocket soak verified; two physical devices untested).
- **Human Visual Sign-Off on Boss Cold Sheets (Batches 1–5):** **`unverified`**.
