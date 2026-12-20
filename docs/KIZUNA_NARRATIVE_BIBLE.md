# KIZUNA Narrative Bible — Canon Story & Citadel Lore Architecture

## 1. Narrative Spine & Canon Continuity
- **Protagonist**: **Happi** (*Citadel Vanguard*, internal pack key `hero_sev_base`) or **SevF** (*Sanctum Blade*, internal pack key `hero_sevf_base` — final canonical display name pending Creator naming decision), descending to find **Sahra** (`"You found her… Sahra."` / `LOCKED_SACRED_VICTORY_LINE`: *“You wanted to bring her home... at least you found her.”*).
- **Original 4-Beat Opening Canon (`src/game/cinematics_tutorial.mjs`)**:
  1. **Sahra Missing** (`beat_1_sahra_missing`, `0–180f`): Silent threshold—Sahra vanished, leaving only a crimson ribbon and unanswered memory.
  2. **Happi Searches** (`beat_2_happi_searches`, `180–360f`): Scanning the ash-choked borderlands where her trail fractures beside hidden stone.
  3. **Falls Into Hole** (`beat_3_fall_into_hole`, `360–540f`): Ground gives way into a subterranean abyss; the fall severs the surface world from the ancient beneath.
  4. **Citadel Arrival** (`beat_4_citadel_arrival`, `540–720f`): Awakening before the monumental Five-Sign Citadel Gate where Dacer's chronicle and the ascent begin.
- **Archivist / Witness**: **Dacer** (`DACERD` Silent Librarian rune-card inscription recovered from `KIZUNA_Complete_Edition.html` and expanded across 31 chronological physical-narrative entries in `src/game/dacerd_story.mjs`).
- **Central Antagonistic Thresholds & Thematic Resonance**:
  - Draws structural weight from quiet endurance, fractured identity/memory beneath forged systems, and cold awe toward ancient non-humanoid architecture (Octavia Butler, Philip K. Dick, *Alien* atmospheric tradition)—strictly without inventing unauthored plot claims.
  - **Wave 1 (`Outer Ash Threshold`)**: Scarred basalt flagstones holding the outer gate shut; Five Signs (`ECHO`, `GATE`, `PETAL`, `QUILL`, `RIBBON`) ward the deeper chamber.
  - **Wave 2 (`Frost Titan — Glacial Sovereign`)**: Keeper of the **Rime Sanctuary**; preserves stillness where grief refuses to yield (`"Ice preserves what grief refuses to bury; step softly over her crystal shelf."`).
  - **Wave 28 (`Sora — Skybound Seraph` / Secret `Sora Gateguard`)**: Reveals the threshold truth—Sora barred the Citadel to contain what waits within, while Sahra stepped beyond the mirror on her own terms. *(Sahra's full origin and ultimate fate outside established Dacer/ending lines remain `UNKNOWN` pending future canon chapters.)*
  - **Wave 31 (`Pip & Pop` Twin Finale)**: Astral Twin Sanctum guardians guarding both the Citadel Victory Gate and the **Cross-Run Stash Unlock** (*Victory #1*) + Space Invaders Tribute Protocol.

## 2. Canon Tone Rules
1. **Consequence Over Exposition**: Every beat shows concrete Citadel artifacts (scarred flagstones, sinkhole rim, mirror shard, Sahra's crimson ribbon, Five Signs, Feathers, Storm Stones) rather than bloated prose walls.
2. **Defeat Respects the Hero**: On lethal damage, Happi / SevF leaves a **Persistent Corpse** (`deadX`, `deadY`) beneath the `"YOU DIED"` overlay as a **130px Sovereign Ascending Soul** rises from the spot—never cutting blindly away from failure.
3. **Secret Canon Pathways**:
   - **5 Signs** (`ECHO`, `GATE`, `PETAL`, `QUILL`, `RIBBON`) arm the **Sora Gateguard** encounter.
   - **5 Feathers** (`W5, W10, W15, W20, W25`) trace Sahra's passage for the Sacred Victory ending.
   - **3 Summoning Stones** (`W10, W18, W25`) awaken the **Hollow Warden** / **Storm Sovereign** lineage (`Storm Sovereign` remains held `EXCEL_SLOT_TBD`, `maxPerRun: 0`).
