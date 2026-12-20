# KIZUNA — SevF Canonical Name Audit

- **Naming Status:** `PENDING_CREATOR_NAMING_DECISION` (zero invented names added)
- **Total Production/Doc Occurrences Audited:** `97`
- **Protected Internal IDs Preserved:** `68` (`sevf`, `hero_sevf_*`, sockets, saves, LAN sync, contracts)
- **Player-Visible Display References Mapped via `src/game/canonical_names.mjs`:** `26`

## Creator Instructions When Ready to Rename `SevF`
1. Update `CANONICAL_NAMES.SEVF_DISPLAY` and `CANONICAL_NAMES.SEVF_TITLE` in `src/game/canonical_names.mjs`.
2. Keep all internal identifiers (`hero_sevf_*`, `heroBase: "sevf"`, LAN packet schemas, and `.kpack.json` keys) unchanged.

## Audited Player-Visible Display & Documentation References
| File | Line | Category | Excerpt |
|---|---|---|---|
| `KIZUNA.html` | 877 | `PLAYER_VISIBLE_DISPLAY` | `<button type="button" class="cc-choice-btn" data-cc-hero="sevf" style="justify-content:center;padding:8px">Female (SevF)</button>` |
| `KIZUNA.html` | 1779 | `PLAYER_VISIBLE_DISPLAY` | `const heroLabel = slot.heroBase === 'sevf' ? 'SevF · Astral Duelist' : 'Sev · Citadel Vanguard';` |
| `KIZUNA.html` | 1924 | `PLAYER_VISIBLE_DISPLAY` | `const genderTxt = heroBase === 'sevf' ? 'Female (SevF)' : 'Male (Sev)';` |
| `KIZUNA.html` | 3123 | `PLAYER_VISIBLE_DISPLAY` | `<div style="font-size:11px;color:var(--muted);margin-top:2px">${combat.player.heroBase === 'sevf' ? 'SevF · Sanctum Blade' : 'Sev · Citadel ` |
| `src/game/attack_spatial_contract.mjs` | 2062 | `PLAYER_VISIBLE_DISPLAY` | `* Authoritative 2.5D player body contact volumes for BOTH Happi (internal id sev) and SevF (internal id sevf).` |
| `src/game/attack_spatial_contract.mjs` | 2068 | `PLAYER_VISIBLE_DISPLAY` | `sevf: { id: 'sevf', label: 'SevF (Female)', radiusPx: 13, minWorldY: 0.0, maxWorldY: 1.42 },` |
| `src/game/canonical_names.mjs` | 30 | `CANONICAL_NAME_MAPPER` | `SEVF_DISPLAY: 'SevF',` |
| `src/game/canonical_names.mjs` | 32 | `PLAYER_VISIBLE_DISPLAY` | `SEVF_TITLE: 'SevF · Sanctum Blade',` |
| `src/game/canonical_names.mjs` | 42 | `CANONICAL_NAME_MAPPER` | `return heroBase === 'sevf' ? CANONICAL_NAMES.SEVF_DISPLAY : CANONICAL_NAMES.PROTAGONIST_MALE;` |
| `src/game/canonical_names.mjs` | 46 | `CANONICAL_NAME_MAPPER` | `return heroBase === 'sevf' ? CANONICAL_NAMES.SEVF_TITLE : CANONICAL_NAMES.PROTAGONIST_MALE_TITLE;` |
| `src/game/save_codex.mjs` | 25 | `PLAYER_VISIBLE_DISPLAY` | `{ id: 'sevf', label: 'Female · SevF (Sanctum Blade)', gender: 'female' },` |
| `src/shared/kizuna_avatars_mobs_items_3d.mjs` | 259 | `PLAYER_VISIBLE_DISPLAY` | `// ── FEMALE SEVF (7 FORMS) ─────────────────────────────────────────────────` |
| `src/shared/kizuna_avatars_mobs_items_3d.mjs` | 262 | `PLAYER_VISIBLE_DISPLAY` | `name: 'SevF (Female · Base Valkyrie)',` |
| `src/shared/kizuna_avatars_mobs_items_3d.mjs` | 293 | `PLAYER_VISIBLE_DISPLAY` | `name: 'SevF (Female · Sunfire Seraph)',` |
| `src/shared/kizuna_avatars_mobs_items_3d.mjs` | 324 | `PLAYER_VISIBLE_DISPLAY` | `name: 'SevF (Female · Cryo Empress)',` |
| `src/shared/kizuna_avatars_mobs_items_3d.mjs` | 355 | `PLAYER_VISIBLE_DISPLAY` | `name: 'SevF (Female · Hive Monarch)',` |
| `src/shared/kizuna_avatars_mobs_items_3d.mjs` | 386 | `PLAYER_VISIBLE_DISPLAY` | `name: 'SevF (Female · Tempest Valkyrie)',` |
| `src/shared/kizuna_avatars_mobs_items_3d.mjs` | 417 | `PLAYER_VISIBLE_DISPLAY` | `name: 'SevF (Female · Void Enchantress)',` |
| `src/shared/kizuna_avatars_mobs_items_3d.mjs` | 448 | `PLAYER_VISIBLE_DISPLAY` | `name: 'SevF (Female · Lunar Huntress)',` |
| `docs/HYDROGEN_HANDOFF_SPEC.md` | 24 | `PLAYER_VISIBLE_DISPLAY` | `- Centering by fullH * 0.56 across mixed 128x74 (neutral) and 232x144 (attack) grids is **forbidden** because it causes vertical foot ` |
| `docs/HYDROGEN_HANDOFF_SPEC.md` | 64 | `PLAYER_VISIBLE_DISPLAY` | `## 4. AAA Canvas2D Hero Avatar & Weapon Socket Contract (Sev & SevF)` |
| `docs/HYDROGEN_HANDOFF_SPEC.md` | 68 | `PLAYER_VISIBLE_DISPLAY` | `- hero_sevf_{base,sunfire,ice,swarm,tempest,void,werewolf}` |
| `docs/KIZUNA_NARRATIVE_BIBLE.md` | 4 | `PLAYER_VISIBLE_DISPLAY` | `- **Protagonist**: **Happi** (*Citadel Vanguard*, internal pack key hero_sev_base) or **SevF** (*Sanctum Blade*, internal pack key hero_s` |
| `docs/KIZUNA_NARRATIVE_BIBLE.md` | 20 | `PLAYER_VISIBLE_DISPLAY` | `2. **Defeat Respects the Hero**: On lethal damage, Happi / SevF leaves a **Persistent Corpse** (deadX, deadY) beneath the "YOU DIED" o` |
| `docs/KIZUNA_PLAYER_JOURNEY.md` | 8 | `PLAYER_VISIBLE_DISPLAY` | `\\| **03 · Character Creation & Wave 1 Tutorial** \\| 0:40–2:00 \\| Personal investment & spatial trust \\| Create Happi or SevF (appearance & p` |
| `docs/KIZUNA_WORLD_ART_BIBLE.md` | 19 | `PLAYER_VISIBLE_DISPLAY` | `\\| **LORE** \\| Happi / SevF fall from the ash threshold into the subterranean abyss and ascend guided by **Dacer** (DACERD), collecting **5 ` |
| `docs/PERFORMANCE_SOAK_REPORT.md` | 50 | `PLAYER_VISIBLE_DISPLAY` | `- **40-Run Descent QC (sev/sevf, Waves 1–31 + NG+1, Kirby-64 combos):** worst frame **41.9 ms** (< 50 ms, 40/40 PASS, 0 console/` |
| `docs/PLAYER_100RUN_QC_REPORT.md` | 9 | `PLAYER_VISIBLE_DISPLAY` | `\\| Descent (sev & sevf, curated + random seeds, Waves 1–31 + NG+1, melee + Kirby-64 drop-skill combos) \\| 40 \\| 40 \\| 0 \\| Worst frame **41.` |
| `docs/ROUND2_COLD_TEST_REPORT.md` | 22 | `PLAYER_VISIBLE_DISPLAY` | `- **Male (sev) & Female (sevf) Portraits (272x284):** Full-head and full-feet portrait framing (live_cc_male.png, live_cc_female.pn` |

Full machine-readable inventory saved in `pipeline/SEVF_NAME_AUDIT.json`.
