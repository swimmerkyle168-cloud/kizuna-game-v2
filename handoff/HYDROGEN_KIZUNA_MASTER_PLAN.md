# HYDROGEN KIZUNA MASTER PLAN

## 1. Mission & Cartridge-Era Modern Engineering Discipline
- Deliver a cohesive, 60 FPS integrated-graphics production ARPG (`KIZUNA.html`) with distinct modular Canvas2D artwork across all **233 Unique/Set/Mythic ("UP") items**, visual Backpack tiles, unified accessible Tooltips, and the **Post-First-Playthrough Cross-Run Stash (3-item extraction)**.
- Keep finalized boss packs untouched and isolate authoring surfaces (`KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`) from `/play`.

## 2. Locked Creator Decisions
- **UP Items** = Unique, Set, and Mythic rarities (233 catalog items + star upgrades).
- **Stash Rule** = Locked during first playthrough (`stats.victories === 0`). Unlocks permanently after first victory. Accessible ONLY before a run (Title Pre-Run Vault) or after a run ends (Post-Run Extraction Screen — max **3 items** extracted per run). Sealed during active runs.
- **Legacy Baseline** = Obsolete Copilot/Muse preview sandboxes retired; reference architectural spirit (60 FPS memory discipline via cached Canvas2D atlases, sparse RLE `.kpack.json`, bounded LRU eviction).

## 3. Critical Path (T-002 -> T-005 -> T-006 -> T-007)
Total expected PERT duration: **3.842 days**.
