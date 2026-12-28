# KIZUNA — Engine Gap Analysis & Prioritized Steal-List

| ID | Priority | Status | Game Source | Title | Details |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `eng:actor_mover_sandbox` | P0 | **FIXED_NOW** | StarCraft II | Sandbox ↔ Live Arena Unified Actor/Mover Renderer | Batch 1 drawBatch1ProjSprite returned false on live .kpack.json packs leaving Isoka A01 as a bare pink vertical dotted stick. Fixed to resolve HD-ASCII companion pack + layered Bungee Gum ribbon. |
| `eng:label_collision_guard` | P0 | **FIXED_NOW** | World of Warcraft / UI | Zero HUD / Label Overlap Guard | Moved FIELD OBSTRUCTIONS above true boss height and raised [ DODGED · CLEAR ] above card labels so nothing sits on Isoka torso or Sev. |
| `eng:vfx_5layer_budget` | P0 | **FIXED_NOW** | Path of Exile 2 / Secret of Mana | 5-Layer Render Priority & VFX Noise Budget | Implemented vfx_readability_layer.mjs capping low-priority ambient noise and enforcing Floor → Telegraph → Body → Projectile → Impact ordering with zero banned blur/filter calls. |
| `eng:charge_flash_cue` | P1 | **FIXED_NOW** | Secret of Mana | 100% Charge Flash-Frame & Rim Outline Helper | Reusable crisp pulse flash cue when hero weapon/boss cast hits commit frame. |
| `eng:rotw_sigil_tether_actors` | P1 | **FIXED_NOW** | Diablo II: Reign of the Warlock | Miasma Chain Ribbon, Ground Sigil & Mirrored Blade Actors | Reusable canvas actors for thick layered elastic tethers (Isoka Bungee Gum), inscribed ground rune sigils, and fanned weapon projections. |
| `eng:233_item_spell_motifs` | P1 | **FIXED_NOW** | Diablo II: ROTW | Deterministic Visual Motif Differentiation (233 Items & 233 Spells) | Breaks the 9-item / 12-spell visual bottleneck with deterministic element + rarity + archetype sigil/rim accents without modifying locked kizuna_items_db_233.mjs. |
| `eng:blind_audit_ui` | P1 | **FIXED_NOW** | Valve / Blizzard QA | In-Sandbox Blind Audit & 8-Game Steal-List Workspace | Hide-labels 1x/2x black-BG cold test across every category with Steal/Keep/Change/Defer pick-list export. |
| `eng:audio_charge_chimes` | P2 | **STEAL_LATER** | Secret of Mana / WoW | Triple-Redundant Cast Chimes & 100% Charge Audio Cue | Expand Web Audio foley with distinct pitch-shifted chimes for charge completion and soak vs avoid telegraphs. |
| `eng:chronicle_loot_filter` | P2 | **STEAL_LATER** | Diablo II: Reign of the Warlock | Chronicle Item Tracker & Tiered Ground Loot Filter | Track discovered unique/set items across runs with color-tiered high-contrast ground beams. |
| `eng:colossal_boss_phases` | P2 | **STEAL_LATER** | Diablo II: ROTW / WoW | Colossal Encounter Phase-Shift Floor Recoloring | Subtle arena floor value shift on boss phase 2/3 transitions for heightened climax clarity. |
| `eng:per_item_bespoke_rle_233` | P3 | **STEAL_LATER** | Diablo II | Individual Hand-Sculpted RLE Sprites for Remaining 224 Items | Replace the remaining shared archetype silhouettes inside a companion core_items_hd.kpack.json. |
