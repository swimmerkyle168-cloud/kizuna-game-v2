# KIZUNA Complete Edition — PERT Release ETA

**Formula:** `E = (O + 4M + P) / 6`  
**Standard Deviation:** `SD = (P - O) / 6`  
**Date:** 2026-12-20

This estimate separates **engineering agent hours** from **real-world calendar days** (because external human playtests, hardware GPU runs, JDK emulator runs, and Creator rulings cannot be compressed into parallel agent compute).

---

## 1. Milestone PERT Table

| Milestone | Scope | O (eng days) | M (eng days) | P (eng days) | E (`PERT` days) | Est. Agent Hours | Est. Calendar Days | Confidence |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **M1: External Playtest Ready** | Git init, playtester instructions, live hover screenshot, optional crash-export JSON, smoke check | 0.5 | 1.0 | 2.0 | **1.08** | 4–8 h | 1–2 days | High |
| **M2: Feature Complete** | Resolve remaining 2 `P2` review tweaks, gamepad polish, Sandbox legacy 404 stub, JVM emulator check | 1.0 | 2.0 | 3.5 | **2.08** | 8–16 h | 2–4 days | High |
| **M3: Content Complete** | Creator defines `Storm Sovereign` (`EXCEL_SLOT_TBD`), approves Wave 2 avatars/secondary motion/lore/audio | 2.0 | 3.5 | 6.5 | **3.75** | 12–28 h | 4–8 days | Medium (Creator-gated) |
| **M4: Single-Player Release (v1.0)** | Integrated-GPU 60 FPS soak, 5–10 human playtests + tuning pass, Firefox/Safari check, CDN gzip setup | 3.0 | 5.5 | 10.0 | **5.83** | 18–40 h | 7–14 days | Medium |
| **M5: Full Release incl. LAN Co-op** | Physical 2-PC Wi-Fi/LAN test, latency/packet-loss hardening, lobby UX polish | 1.5 | 3.0 | 6.0 | **3.25** | 10–24 h | 4–9 days | Medium |
| **M6: Final Creator Polish & Gold (`CG-05`)** | Pack weight trim (`351.9 MB` CDN strategy), monolith splits (`boss_director` etc.), final sign-off | 2.0 | 4.0 | 8.0 | **4.33** | 16–32 h | 5–10 days | Medium-High |

*Note: M1–M6 represent incremental remaining effort from current repo state (`2026-12-20`). Cumulative **M1→M4 (Single-Player v1.0)** ≈ **12.75 PERT days** (`~14–28 calendar days` with human playtest cycles). Cumulative **M1→M6 (Full Release + LAN + Polish)** ≈ **20.33 PERT days** (`~23–47 calendar days`).*

---

## 2. Critical Path (Remaining Work)

```text
  [Init .git + Tag Baseline] -> [External Human Playtests (CMP-25)]
                                            |
  [Creator Rules: Storm TBD + P2/Art/Audio] +-> [Balance & Feel Pass]
                                            |
  [Hardware GPU 60 FPS Soak (CMP-18)] ------+-> [Cross-Browser & CDN Gzip (CMP-20)]
                                            |
                                            +-> [Physical 2-PC LAN Test (CMP-17)]
                                            |
                                            v
                                  [CG-05 Gold Sign-Off (CMP-21)]
```

**Longest Pole / True Bottleneck:** Real human playtests + Creator decisions (`Storm Sovereign` & art/audio sign-offs), **not** code generation speed.

---

## 3. Immediate First Actions (Next 48 Hours)

1. Initialize `.git`, commit current verified baseline, and tag `kizuna-pre-playtest`.
2. Send single-player playtest build (`KIZUNA.html` / `dist/`) to 5–10 external testers with `F3` HUD instructions.
3. Run `npm run test:firestore:emulator` on a workstation with Java/JDK + Firebase CLI to close the final `CMP-02` verification caveat.
4. Run a 15-minute integrated-GPU Wave 1–34 soak (noting avg/p95/p99 from `F3` HUD).
5. Capture Creator decision on `Storm Sovereign` (`EXCEL_SLOT_TBD`) to unblock Content Complete (`M3`).
