# KIZUNA — Midway of Madness (`Topson` / Dota 2 PvE) Study & Honest Verification Status

**Reference Video:** https://www.youtube.com/watch?v=s3lIbtPav8Q  
**Title / Creator (verified via oEmbed):** TOPSON's WTF BUILD BREAKS Dota 2's NEW PvE FINAL BOSS on HARDEST DIFFICULTY! – Midway of Madness (`hOlyhexOr`)  
**Workspace Git / Media / Gemini Key Verification Status:**
- **`.git` repository in workspace:** **Absent** (no commit history or pushed GitHub video blobs accessible locally inside `/app/applet`).
- **Local Midway of Madness MP4:** **Absent** (`public/assets/aistudio/` holds the 22 preserved D2R/ROTW/Mana MP4s, not the Midway upload).
- **`GEMINI_API_KEY` env secret:** **Unset** (`BLOCKED` for server-side YouTube frame analysis).
- **Per-Frame Video Timestamps / Topson Build Exact Numbers:** **`BLOCKED` (`API_KEY_REQUIRED` / `LOCAL_MP4_MISSING`)** — zero timestamps, damage numbers, or build tooltips are fabricated.

---

## 1. Verified Game Mechanics (Web-Researched Dota 2 Custom Game: *Midway of Madness*)

Unlike fabricated video timestamps, the underlying encounter mechanics of the Dota 2 PvE custom game **Midway of Madness** (*Grand Finale Boss: Cogliacci, the Puppet King*) are verified craft benchmarks relevant to KIZUNA's boss director, lighting clarity, and item-counter design:

1. **Final Boss — *Cogliacci, the Puppet King*:**
   - **Signature Mechanics (Multi-Axis Readability Under Pressure):**
     - **Whip Lash:** Wide telegraphed melee/mid-range lash sweeping an arc with distinct windup posture before lethal strike.
     - **Unicycle Charge:** High-velocity linear rush requiring crisp lateral dash/reposition timing (`windup_track -> lock -> line charge`).
     - **Rotating Saws (Invulnerability + Positional Counter):** Spawns orbiting/spinning saw blades while guarding; counterplay rewards defensive displacement/invulnerability tools (e.g., *Wind Waker* cyclone avoidance) and strict spatial-band discipline.
     - **Darkness / Spotlight Aura Drain:** Narrows arena visibility into illuminated safe pockets vs. oppressive peripheral darkness, punishing players who lose spatial bearing and draining vitality outside safe zones.
   - **Difficulty 4+ Phase 2 (*Encore*):** Escalates cleanly at HP threshold with intensified saw overlap, tighter safe lighting windows, and compressed recovery beats while keeping telegraph hierarchy legible.

---

## 2. Structural PvE Transfer Lessons for KIZUNA / Anvil2D

1. **Value & Silhouette Survival in Darkness:** *Cogliacci*'s Spotlight vs. Darkness fight validates why KIZUNA's actors (Happi, Lina Reverse, Frost, Ronin) MUST render as crisp, luminous negative-space ASCII strokes (`underFill: false`, bright key strokes over dark arenas) rather than muddy opaque blocks.
2. **Counterplay Windows Over Unreadable Bullet Soup:** Overlapping *Rotating Saws* + *Whip Lash* + *Unicycle Charge* stay fair only when `lock -> active -> recovery` phases map `1:1` between ground telegraph and weapon/saw socket geometry (`atk_render_size` + `deriveTelegraphFromHitbox`).
3. **Phase 2 Cadence Escalation:** Maps directly to `boss_director.mjs` Phase 2 (`hp <= 0.5 * maxHp`, `×1.25` speed, `×0.78` attack cadence, strict recovery floor).

---

## 3. Unblocking Full Frame-by-Frame Study
1. Set `GEMINI_API_KEY` in Settings > Secrets, OR place the local Midway MP4 into `public/assets/aistudio/`.
2. Open **Boss Sandbox → Studio → Video Lab** and trigger `POST /api/video-lab/analyze-youtube`.
3. `src/server/gemini_video_analyzer.mjs` will populate exact verified `runSummary` and `T0–T7` timestamps into `pipeline/video_lab/gemini_youtube_analyses.json`.
