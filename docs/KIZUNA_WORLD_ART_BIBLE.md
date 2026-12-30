# KIZUNA World Art Bible — Lore-Driven Environmental & UI Grammar

**Status:** Canonical Art Direction Constitution (companion to `docs/KIZUNA_NARRATIVE_BIBLE.md`, `docs/KIZUNA_ECOSYSTEM_BIBLE.md`, and `pipeline/KIZUNA_ONE_LENS_ART_DIRECTION.md`).
**Zero-Invention Rule:** Every architectural motif, material, relic, sigil, and UI ornament below derives strictly from established files: `src/game/dacerd_story.mjs`, `docs/KIZUNA_NARRATIVE_BIBLE.md`, `src/game/contracts.mjs`, `src/game/terrain_arena_system.mjs`, and `pipeline/KIZUNA_ONE_LENS_ART_DIRECTION.md`.
**Ecology & Rose Window Alignment (`ECO-E1 / ECO-E2`):** Stage 0 (`sunlit_threshold_village`) hosts open-sky trees (`sakura`, `ginkgo`, `pine`, `cypress`), whereas Stage 1 (`obsidian_courtyard`) is a subterranean mountain cavern beneath the sinkhole oculus hosting damp crevice ferns, rim ivy, moss, seep fungi, and moonblossoms. The Title Cathedral Rose Window is canonically **`8-petal`** displaying the Five Signs color sequence (`Ruby, Amber, Emerald, Cerulean, Amethyst`).

---

## 1. Visual Pillar
> **DARK MEDIEVAL FANTASY + MYSTICAL SCIENCE FICTION + ANCIENT SUPERNATURAL POWER + DENSE PAINTERLY ASCII CRAFTSMANSHIP**

Not generic dark rectangles with flat yellow borders. Every screen and chamber must read as **forged Citadel masonry, riveted wootz iron, engraved antique bronze/gold, arcane crystal instrumentation, and ancient seal-work** built around the search for **Sahra** across 31 ascending waves.

---

## 2. Canonical Chain: LORE → CIVILIZATION → ARCHITECTURE → MATERIALS → TECH/MAGIC → ENVIRONMENT → UI → VFX

| Layer | Established Canon Source | Visual Translation |
|---|---|---|
| **LORE** | Happi / SevF fall from the ash threshold into the subterranean abyss and ascend guided by **Dacer** (`DACERD`), collecting **5 Signs** (`Echo`, `Gate`, `Petal`, `Quill`, `Ribbon`), **5 Feathers**, and **3 Summoning Stones** toward **Sahra** beyond the mirror (W28 Sora, W29 Starweaver, W30 Time Oracle, W31 Pip & Pop). | Sinkhole chasm rim, monumental threshold gates, mirror-axis symmetry, seal-rings with 5 Sign nodes, carved rune-plates, cracked obsidian seams. |
| **CIVILIZATION** | An ancient oath-bound Citadel holding alchemical vats (Wobble), Relic Foundry forge-hammers (W14), banned archive ledgers (Librarian W20), and an upper Astral Astrolabe (Starweaver W29 / Time Oracle W30). | Layered periods: scarred medieval stone foundations retrofitted with riveted bronze conduits, iron plating, and astronomical brass rings. |
| **ARCHITECTURE** | Watch-gate courtyards (W1–7), hexagonal resin hive vaults (W8–13), riveted forge halls & banquet rooms (W14–20), sunken quay timbers & briar lamps (W21–27), Twin Sanctum astrolabe & mirror hall (W28–31). | Biome-distinct floor geometry cached statically offscreen (`paintStaticTerrainFloor`), chamfered stone tablets, mitered corner brackets, double-ruled engraved borders. |
| **MATERIALS** | Shared One-Lens swatch table (`wootz_steel`, `tarnished_gold`, `shakudo_patina`, `obsidian`, `frost_crystal`, `spirit_jade`, `void_onyx`, `bone_ivory`, `ash_ember`). | Matte charcoal-obsidian slab surfaces (`#0b0b0f`–`#15141c`), forged iron recesses, antique-gold engraved filigree (`#d4a938` / `#523e1e`), subtle crystal-cyan arcane cores (`#38bdf8`). |
| **TECH / MAGIC** | Cracked alchemical core (W7), voltaic brass crescendo pit (W17), clockwork sandless glass & astrolabe gears (W30), 3 Summoning Stones (Tristram throwback W10/18/25 → Hollow Warden W27), 5 Signs unsealing Sora (W28). | Precision tick-marks, rivet studs, concentric astrolabe arcs, rune seals, engraved hairline SVG ornaments (zero neon spam, zero heavy blur filters). |
| **ENVIRONMENT** | 5 Citadel biomes in `CITADEL_BIOMES` + 3 secret layouts (`hollow_tristram`, `pork_hearth`, `stormpeak_tbd` held). | Low-value floor (`8–22%`, `<=25%` sat) with unmistakable carved masonry/hex/rivet/plank/astrolabe blueprints so telegraphs (`40–65%`) and projectiles (`80–100%`) always pop first. |
| **UI** | `KIZUNA.html` + `src/game/ui_theme.css` across Title, Save Files, Character Creation, Opening, HUD, Shop, Stash, Pause/Codex, Settings, LAN Lobby, Death/Victory/NG+. | Chamfered obsidian stone tablets with corner rivet/bracket SVG filigree, engraved Citadel Gate ASCII backdrop behind Title/Saves, metallic bevelled plates for primary actions, manuscript borders for Codex/Lore, vault/ledger frames for Shop & Stash, rune-seal portraits on the 3 Save Slots. |
| **VFX** | Shared 6-Phase Radial Wavefront Grammar (`lightning`, `ice`, `fire`, `void`, `poison`, `physical`), One-Lens crisp pixel blits (`imageSmoothingEnabled = false`), unified grounding shadows. | ASCII material wavefronts & crisp geometric telegraph ticks; zero `ctx.filter`, zero `shadowBlur`, zero per-frame gradients to preserve 60 FPS on weak integrated GPUs. |

---

## 3. Biome Identity Matrix (Waves 1–31)

1. **Outer Obsidian Courtyard (W1–7 · `#060911` / `#1e293b` / `#38bdf8`)**
   - *Story Anchor:* Scarred basalt flagstones from Happi’s arrival beneath the sinkhole; watch-gate framing Frost’s rime shelf, Ronin’s broken scabbard, Isoka’s Sign of Echo mirror shard, Moonhowl’s watch, Lina’s hearth, and Wobble’s cracked alchemical core.
   - *Floor Grammar:* Staggered basalt flagstone seams, cracked central oath circle, north watch-gate threshold chevrons, 4 iron corner brazier mounts.
2. **Amber Hive & Catacombs (W8–13 · `#0a0806` / `#3f2e18` / `#f59e0b`)**
   - *Story Anchor:* Dormant resin vaults enclosing intruders across Hornet, Broodmother, Scarab (Sign of Gate), Honeybear’s pantry vault, and Queen Vespa.
   - *Floor Grammar:* Concentric hexagonal honeycomb resin cells radiating from center, axial comb ribs, corner amber pilasters.
3. **Sunken Quarry & Relic Foundry (W14–20 · `#060a0c` / `#1e3a42` / `#2dd4bf`)**
   - *Story Anchor:* Cold-iron forge hammers, Pork King’s gilded banquet hall, Gargantua’s Sign of Petal, Conductor’s voltaic brass pit, Dreadnought’s ballast plating, Indie’s blueprints, and Librarian’s Sign of Quill.
   - *Floor Grammar:* Riveted iron floor plates, orthogonal recessed cooling-grate channels, corner bolt gussets.
4. **Briar Trench & Sunken Sea (W21–27 · `#060a08` / `#1c3b2d` / `#34d399`)**
   - *Story Anchor:* Barnacled sunken quay timbers (Brinebeard), Leviathan trench, Thorn Djinn’s briar lamp, canopy gold (Bananqueen), Sugarplum’s Sign of Ribbon, and Tristram’s 3 Summoning Stones (Hollow Warden).
   - *Floor Grammar:* Tide-worn horizontal quay planks, braided mooring ring arcs, ironbriar corner anchor flourishes.
5. **Astral Gate & Twin Sanctum (W28–31 · `#07060d` / `#2f2759` / `#c084fc`)**
   - *Story Anchor:* Sora’s threshold mirror, Starweaver’s scorched-gold astral loom, Time Oracle’s sandless clockwork astrolabe, and Pip & Pop’s twin curtain call.
   - *Floor Grammar:* Concentric astrolabe rings, cardinal degree ticks, twin-mirror cross-axes framing the arena center.

---

## 4. UI Craftsmanship & Performance Rules

1. **Zero Generic Flash Boxes:** No plain rounded rectangles with single flat gold borders. Use chamfered stone-tablet corners (`clip-path`), layered inner bronze bevels, subtle etched SVG corner brackets/rivets, and double-rule antique-gold dividers with diamond/astrolabe nodes.
2. **Low-End iGPU Safe:** Zero `backdrop-filter: blur(...)`, zero continuous CSS keyframe glow loops, zero `ctx.filter`/`shadowBlur` on canvas. Depth comes strictly from **pre-baked value hierarchy, crisp SVG linework, inset hairline bevels, and engraved ASCII architectural watermarks**.
3. **Typography Hierarchy:**
   - *Display / Citadel Titles:* `Cinzel`, Georgia, serif (tracked uppercase / antique gold gradient fill where legible).
   - *Lore / Dacer Inscriptions:* Georgia italic, warm parchment `#e7d9b4`, typographic curly quotes.
   - *Telemetry / Numbers / Keybinds:* `JetBrains Mono` with `tabular-nums`.
   - *UI Body:* `Plus Jakarta Sans`, high-contrast `#f1f5f9` / `#a6b2c6`.
4. **Held Content Honesty:** `Storm Sovereign` (`stormpeak_tbd`) remains `HELD / EXCEL_SLOT_TBD` (`maxPerRun: 0`). No fabricated visual claims or invented lore are permitted to fill held slots.
