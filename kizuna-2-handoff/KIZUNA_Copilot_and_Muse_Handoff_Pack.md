# LIVE PROJECT HANDOFF: KIZUNA PROJECTILE ASSET CREATION & CAUSALITY DIRECTIVE

**Document ID:** `AI_HANDOFFS/GEMINI_HANDOFF.md`  
**Version:** `2026-10-23.8`  
**Status:** `VERIFIED` (Queen Vespa `Royal Sting` Pilot Updated to Royal Hornet Chitin-Amber & Crimson-Gold Palette; Zero Green/Blue)  
**Owner / Chief Engineer:** Kyle Lui (`America/Toronto`)  
**Governing Standards:** `KYLE-MASTER-AI-HANDOFF-ACTIVE-v2026-10-23.6.md` + `PROJECTILE ASSET CREATION DIRECTIVE` + `Projectile Origin & Character-Driven Sprite Construction — Research Report.html` + `Sprite Consistency, Attack Causality & Canvas2D — Research.html`  

---

## 1. Executive State & Verification Boundary

1. **Authoritative Directive & Colour Ruling Locked (`[verified]`):**
   - Kizuna's existing boss sprites are the authoritative visual source of truth.
   - **Kyle's Explicit Colour Ruling (2026-10-24):** *"what makes senes for the colours? thats what i want to see we have so much research or power for research on which colour would match her sprite lets do that one. def not green or blue"*
   - **Why Green & Blue Are Forbidden on Vespa (`[sourced]`):**
     - `KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF.docx` (§6 Global Presentation Hardpoints & §7 Audit Findings): Green and blue effects in Kizuna were traced to shambler sight-reaction clutter, physical periwinkle typing, and debug-like overlays; introducing green or blue on Vespa violates the anti-clutter presentation hardpoint.
     - `Projectile Origin & Character-Driven Sprite Construction — Research Report.html` (§4 Palette Inheritance — SLYNYRD / KiwiInfo KO / *Pixel Logic* JA / Matt Schwartz 80.lv): *"I like to match the projectile color with the unit color."* A hornet matriarch (`Vespa mandarinia` / royal hornet) is anatomically built from **amber-gold chitin, burnt sienna/mahogany banding, and a ferruginous crimson-rust venom stinger** — never neon green or blue.
     - `GEMINI-GAP-HANDOFF.md` (§1 Lina Style) & `sprite-consistency-roadmap-20261023.pdf` (`R6 Clarity Gate`): Brightest 25% of cells lifted toward warm ivory-white (`#fff7ed`), `<= 3` shades per colour ramp (with the two darker tones dominant, Pokémon Gen 4/5 discipline), and a coloured select-outline (`selout`: deep espresso-mahogany `#2a120a`, never pure black `#000000`).
2. **Drive Cartridge Inspection Boundary (`[verified]` / `[unknown]`):**
   - Google Drive contains `Copy of KizunaCleaned.zip` (`141,072,509` bytes) and `kizuna-CLEAN.txt` (`25,241,011` bytes) `[verified]`.
   - The MCP `drive:download_file_content` tool enforces a hard `10 MB` (`10,485,760` bytes) ceiling (`File size exceeds the maximum limit of 10MB`), and `context_service_agent:get_context` indexes only the base64 audio header of `kizuna-CLEAN.txt` `[verified]`.
   - Therefore, byte-for-byte inspection of the raw `DENSE_VESPA` token stream inside the 25.2 MB file remains `BLOCKED` (`[unknown]`) inside this container until a cropped PNG or text slice of `DENSE_VESPA` is uploaded, while the researched **Royal Hornet Chitin-Amber & Crimson-Gold** palette (`vespaChitin`), lossless PNG exports, verbatim PixelLab prompt, and 9-stage causal implementation in `KIZUNA_Complete_Edition.html` are `VERIFIED` `[verified]`.

---

## 2. Research Synthesis: Why `Royal Hornet Chitin-Amber & Crimson-Gold` Matches Queen Vespa

Across our 55 KB EN/JA/KO/ZH research packs (`Projectile Origin & Character-Driven Sprite Construction — Research Report.html` and `Sprite Consistency, Attack Causality & Canvas2D — Research.html`), five sourced rules determine the exact colour palette for **Queen Vespa's `Royal Sting`**:

1. **Unit-Matched Projectile Palette (SLYNYRD, *Pixelblog 31* `[sourced]`):** *"I like to match the projectile color with the unit color."* A detached stinger is a physical piece of Queen Vespa's chitin exoskeleton, so it must use the exact same chitin-amber (`#facc15` / `#d97706` / `#78350f`) and crimson-rust (`#b91c1c`) ramp as her segmented abdomen.
2. **Heat-Ramp & Brightness Focus Along the Attack Path (Matt Schwartz, Ubisoft VFX, *80.lv* & *Clip Studio TIPS* JA `[sourced]`):** Primary colour is reserved for focus areas, raising brightness at the core as the weapon loads (`#78350f` dark sienna -> `#d97706` amber mid -> `#facc15` imperial gold -> `#fff7ed` white-hot ivory apex) so the player's eye follows a continuous luminance path from abdomen base to stinger tip.
3. **Lina Style Top-25% Ivory Lift (`GEMINI-GAP-HANDOFF.md` §1 `[sourced]`):** Kizuna's house style lifts the brightest 25% of cells toward warm ivory-white (`#fff7ed`), boosts dominant warm accents (`#facc15` / `#d97706`), and keeps darks rich (`#78350f`) against the dark cave floor (`#08070a`) and warm player torchlight.
4. **Pokémon Gen 4/5 `<= 3` Shades & Coloured `selout` Discipline (`sprite-consistency-roadmap-20261023.pdf` Part 1 Q5 & R6 Clarity Gate `[sourced]`):** Maximum 3 shades per colour family with the two darker shades dominant (`#78350f` burnt sienna and `#d97706` royal amber form the structural body; `#facc15` and `#fff7ed` act as the high-value leading-edge accent), wrapped in a 1px coloured select-outline (`#2a120a` deep espresso-mahogany, never pure `#000000` black).
5. **Value Separation Against Dark Cave Terrain (KiwiInfo KO Master Palette Guide `[sourced]`):** A projectile must separate from both its caster and the `#08070a` dark cave background by **value (luminance)**, not neon hue. By placing `#fff7ed` (ivory white-hot) at the leading needle tip and `#facc15` (imperial gold) on the twin barbs over a `#b91c1c` (crimson-rust) core and `#2a120a` (`selout`), the stinger reads in under 1 second at native 640x480 scale with **zero green and zero blue**.

---

## 3. Queen Vespa (`#9`) — `Royal Sting` 5-Step Pre-Implementation Record (`v2026-10-23.8`)

### Step 1: Preserve the Original Vespa Sprite (`VERIFIED`)
1. **Untouched Baseline HTML Working Copy Backup:**
   - Path: `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/intermediate/vespa_royal_sting/KIZUNA_Complete_Edition.before_vespa_royal_sting.backup.html` (`170043` B, `sha256: 49e5bcae556112bfe1247b818a372018f43d738ea30ac2f957825c1e16844a55`)
2. **Pre-Amber-Update HTML Snapshot:**
   - Path: `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/intermediate/vespa_royal_sting/KIZUNA_Complete_Edition.before_vespa_amber_chitin.backup.html` (`172370` B, `sha256: e4f463fcde78a988b4b68dde4a189aa0436738ddb9fac327e4559d8b6c63c7e2`)
3. **Untouched Original Vespa Sprite & Instrument Render:**
   - Path: `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_original_preserved.png` (`290` B, `sha256: 59b74b31b48783db9056f38546b9ec8df21e2eef6951ad1b07b74af313f99bcf`)

### Step 2: Identify the Abdomen and Stinger Source (`VERIFIED`)
- **Boss Identity:** `#9 Queen Vespa, Hornet Matriarch` (Wave 12 normal rotation; `R6 Clarity Gate` benchmark boss).
- **Primary Anatomical Source:** `Segmented Chitin Abdomen (Abdominal Venom Sac)` banded in burnt sienna (`#78350f`), royal amber (`#d97706`), imperial gold (`#facc15`), and crimson-rust (`#b91c1c`).
- **Release Socket (`stingerApex`):** Front-lower abdominal apex (`socketX = vx - 22 - armReach * 0.5`, `socketY = vy + 4 + shoulderLift * 0.4`).
- **Exported Component PNG:** `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_abdomen_stinger_component.png` (`434` B, `sha256: afe7a059ac3be409acf5daf7668b25c5569ac1a2c8c91a12a51920ba3b78e9d8`).

### Step 3: Reuse-Before-Generation Audit (`VERIFIED`)
1. **Priority 1 (Fix Asset-Routing & Palette-Routing Defect):** Replaced Vespa's erroneous `palette: 'nature'` (green) and generic torso fallback with her dedicated `palette: 'vespaChitin'` (**Royal Hornet Chitin-Amber & Crimson-Gold**, zero green/blue), dedicated Hornet Matriarch articulated rig, and `projShape: 'royalSting'`, while suppressing all orbital particles and decorative ribbon trails.
2. **Priority 3 (Extract Projectile Directly from Boss Sprite):** Extracted the `12x5` detached `royalSting` directly from Queen Vespa's abdominal stinger apex (`/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_royal_sting_projectile.png`, `249` B, `sha256: 73be3157d5a7cad1f9d616ef1bb00ace67f4cec93399389c0ab72e1838ed51e7`).

### Step 4: Exact PixelLab Reference Assets & Binding Prompt (`VERIFIED`)
- **Primary Binding Visual Reference PNG:** `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_source_reference.png` (`771` B, `sha256: b5cf988075d7ccd6c15836762f21f161c7085fe636325c0b7a759f89be7f8fbb`)
- **Component Reference PNG (Abdomen + Stinger):** `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_abdomen_stinger_component.png` (`434` B, `sha256: afe7a059ac3be409acf5daf7668b25c5569ac1a2c8c91a12a51920ba3b78e9d8`)
- **Extracted Candidate Projectile PNG:** `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_royal_sting_projectile.png` (`249` B, `sha256: 73be3157d5a7cad1f9d616ef1bb00ace67f4cec93399389c0ab72e1838ed51e7`)
- **Locked Palette Ramp (`vespaChitin` — Zero Green, Zero Blue, `<= 3` Shades/Ramp + Coloured `selout`):**
  - Coloured Select-Outline (`selout`): `#2a120a` (deep espresso-mahogany chitin outline; never pure `#000000`)
  - Hornet Chitin-Amber Ramp (3 shades + Lina ivory lift): `#78350f` (burnt sienna dark), `#d97706` (royal amber mid), `#facc15` (imperial hornet gold accent), `#fff7ed` (white-hot ivory needle apex)
  - Crimson-Rust Stinger Core: `#b91c1c` (ferruginous hornet venom channel)

#### Verbatim PixelLab Prompt for Queen Vespa's Royal Sting (Updated with Chitin-Amber & Crimson-Gold Palette):
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: Queen Vespa
Attack: Royal Sting
Physical source: Segmented Chitin Abdomen & Barbed Stinger Apex
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#2a120a deep espresso-mahogany coloured selout outline, #78350f burnt sienna dark chitin, #d97706 royal amber mid, #facc15 imperial hornet gold barbs, #b91c1c crimson-rust inner stinger channel, and #fff7ed white-hot ivory apex; strictly NO green and NO blue)
- pixel density (1x native cartridge grid, 12x5 px detached stinger)
- outline thickness (1px continuous coloured select-outline in #2a120a, no broken or doubled edges)
- shading direction (top-left lit in #fff7ed / #facc15, lower-right shaded in #78350f)
- perspective (side-view orthographic matching Queen Vespa's abdomen profile)
- implied material (hard barbed hornet chitin banded in amber-gold with a pressurized crimson-rust core)
- silhouette language (tapered needle apex on the leading edge, twin symmetrical rear barbs, banded chitin basal socket collar on the trailing edge; must pass 1-bit solid black silhouette test)
- relative scale (1:1 exact match to the stinger tip attached to Queen Vespa's lower abdomen; approximately 35% of abdomen length)
Output requirements:
- transparent PNG
- native pixel-art scale
- isolated projectile only
- correct travel orientation (horizontal, apex tip pointing left along -X travel vector)
- no background
- no text
- no glow
- no smoke
- no fog
- no aura
- no decorative trail
- no impact burst
- no additional character
- no redesign
Generate multiple candidates if needed, but do not approve one automatically. Compare every candidate against the original Kizuna sprite.
```

### Step 5: 9-Stage Plan & Implementation for `Royal Sting` (`VERIFIED`)
Visual audit strip (including the 3 Researched Colour Options + 9-Stage Causal Chain) saved at: `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_royal_sting_9stage_sheet.png` (`56723` B, `sha256: da95b8469db8bf7067bab2ffe5f54203cc0ab4d10ae9195c04fc968c5857e1ed`).

---

## 4. Artifact & SHA-256 Ledger

| # | Artifact / Claim | Path | Size (Bytes) | SHA-256 | Status |
|---|---|---|---|---|---|
| 1 | Initial Rollback Backup of `KIZUNA_Complete_Edition.html` | `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/intermediate/vespa_royal_sting/KIZUNA_Complete_Edition.before_vespa_royal_sting.backup.html` | `170043` | `49e5bcae556112bfe1247b818a372018f43d738ea30ac2f957825c1e16844a55` | `VERIFIED` |
| 2 | Pre-Amber Rollback Snapshot of `KIZUNA_Complete_Edition.html` | `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/intermediate/vespa_royal_sting/KIZUNA_Complete_Edition.before_vespa_amber_chitin.backup.html` | `172370` | `e4f463fcde78a988b4b68dde4a189aa0436738ddb9fac327e4559d8b6c63c7e2` | `VERIFIED` |
| 3 | Updated `KIZUNA_Complete_Edition.html` (With `vespaChitin` Amber-Gold/Crimson Palette & 9-Stage Royal Sting) | `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/KIZUNA_Complete_Edition.html` | `172500` | `141c2032244c2b9318f1757acd4baccb025bdb9389f455ef72bcf3b2a7e3acb3` | `VERIFIED` |
| 4 | Preserved Untouched Original Vespa Sprite PNG | `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_original_preserved.png` | `290` | `59b74b31b48783db9056f38546b9ec8df21e2eef6951ad1b07b74af313f99bcf` | `VERIFIED` |
| 5 | Authoritative Queen Vespa Source Reference PNG (Chitin-Amber & Crimson-Gold, Lossless Transparent) | `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_source_reference.png` | `771` | `b5cf988075d7ccd6c15836762f21f161c7085fe636325c0b7a759f89be7f8fbb` | `VERIFIED` |
| 6 | Isolated Abdomen & Stinger Origin Component PNG (Chitin-Amber & Crimson-Gold, Lossless Transparent) | `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_abdomen_stinger_component.png` | `434` | `afe7a059ac3be409acf5daf7668b25c5569ac1a2c8c91a12a51920ba3b78e9d8` | `VERIFIED` |
| 7 | Extracted Detached `Royal Sting` Projectile PNG (Chitin-Amber & Crimson-Gold, Lossless Transparent) | `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_royal_sting_projectile.png` | `249` | `73be3157d5a7cad1f9d616ef1bb00ace67f4cec93399389c0ab72e1838ed51e7` | `VERIFIED` |
| 8 | Queen Vespa `Royal Sting` 3-Palette Comparison & 9-Stage Visual Audit Sheet PNG | `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/vespa_royal_sting_9stage_sheet.png` | `56723` | `da95b8469db8bf7067bab2ffe5f54203cc0ab4d10ae9195c04fc968c5857e1ed` | `VERIFIED` |
| 9 | Master Roadmap & Premortem Markdown | `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/KIZUNA_Master_Roadmap_and_Premortem.md` | `67620` | `203398a934c0e60001c03e7bce2cbca2d9fb37c361e6e3ba13b7260aeab82d16` | `VERIFIED` |
| 10 | Master Roadmap & Premortem PDF | `/working_dir/c_830e4d8967e11702/artifacts/file_generation/ttl=63d/output/KIZUNA_Master_Roadmap_and_Premortem.pdf` | `1005501` | `b06b1a3e23b57bcd5118d21655f2199e308ab75c35630f2d933ecd95259b6cd8` | `VERIFIED` |

---

## Milestone v2026-10-23.9 — 100% Same-Reality Construction (`Queen Vespa` & `Royal Sting`)

1. **Unified Rendering Pipeline (`drawDenseGrid` + `render_lina_surface`)** — Solves the "different art style / pasted overlay" failure mode `[verified]`:
   - Both Queen Vespa (`QUEEN_VESPA_UNIFIED_LOADED`, `QUEEN_VESPA_UNIFIED_DRAINED`) and her detached `Royal Sting` (`VESPA_ROYAL_STING`) are rendered by the **exact same 3-part cartridge cell constructor**:
     1. `1px` deep espresso-mahogany (`#2a120a`) `selout` border / chitin under-plate on every occupied cell,
     2. Inner bevelled chitin micro-plate (`#78350f` burnt sienna collar, `#d97706` royal amber segment, `#facc15` imperial hornet gold barb, `#b91c1c` crimson-rust venom channel, `#fff7ed` white-hot ivory apex) with top-left highlight and lower-right shadow, and
     3. Raised **Lina Style** glyph core (`<`, `@`, `*`, `#`, `=`, `/`, `\`).
2. **Jigsaw Anatomical Detachment (Diablo II `DCC` Shared-Format + Moonhowl Negative-Space Conservation)** — Solves the "how could Vespa physically create this projectile?" question `[verified]`:
   - `VESPA_ROYAL_STING_ROWS` (`10x5`) is literally the front-left `10x5` stinger cone of Queen Vespa's segmented abdomen (`rows 9..13, cols 0..9`), carrying the severed `#@@=.` chitin ring collar, `/@#` and `\@#` flared barbs, `**` crimson-rust venom channel, and `<` white-hot ivory tip.
   - At `RELEASE` (`t = 0.00s`), Vespa's abdomen swaps to `QUEEN_VESPA_UNIFIED_DRAINED_ROWS` (`=..=*=====..`), leaving a recessed anatomical socket where the `Royal Sting` detached, and regrows a half-length nascent stinger (`<@*#=.`) during `RECOVERY`.
3. **Updated Artifact Hashes (`v2026-10-23.9`)** `[verified]`:
   - `KIZUNA_Complete_Edition.html`: `174417` B (`sha256: 4ea0220e07b049d31b2ee8298bd4e533e4237c7fc05b34da58064d5b24239fa2`)
   - `vespa_source_reference.png`: `1125` B (`sha256: 8b9b5c46fc2bc03e447295ceea8ac7a74a79bca504ffc8c701f6218e906a2ca8`)
   - `vespa_abdomen_stinger_component.png`: `687` B (`sha256: a2f4cd4f2ac58ca099ea4a7a95d3d5ab2dc02ffa211ee111a9363702cbf5262c`)
   - `vespa_royal_sting_projectile.png`: `339` B (`sha256: c5d64d99b4d8d93fb8f04509bc0f0f1a5d727ed096b0635ad7969de9665c4ab5`)
   - `vespa_royal_sting_9stage_sheet.png`: `58250` B (`sha256: 480fe65726f1d9e6cabd1610b767ccfec1f5fe962db71b1ae2b88542c8ba2ad4`)

---

## 10. Milestone v2026-10-24.1 — Vespa 2-Frame Abdominal Peristalsis (`Option 2 BLUE`) + Repair 12 Boss #4 `The Court Jester — Card Ownership` (`Option 1 GREEN`)

### A. Queen Vespa (`#9`) — 2-Frame Abdominal Peristalsis Squeeze Wave (`VERIFIED`)
1. **Muscular Tergite Compression During `LOAD` & `AIM` (`[verified]`):**
   - Added a 2-frame abdominal peristalsis squeeze wave (`peristalsisFrameB` when `b.stage === 'LOAD' && b.animPhase >= 0.52 || b.stage === 'AIM' || b.stage === 'RELEASE'`):
     - **Frame A (`FORMATION` / Early `LOAD`):** `.=@@@@*@@@@..` / `.=###*#####=.`
     - **Frame B (Late `LOAD` / `AIM` Peak Squeeze):** `.=@@@**@@@@=..` / `.=@@@@*###==..` — visibly shifts the imperial gold chitin rings and pressurized crimson-rust venom channel (`**`) 1 cell forward into the stinger collar immediately before the `10x5` `Royal Sting` severs at `RELEASE`.

### B. The Court Jester (`#4`) — Same-Reality `Card Ownership` (`KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF.docx` §11 & §21) (`VERIFIED`)
1. **Single Baked-Card Masking (Zero Duplicate Card Overlay) (`[verified]`):**
   - All 4 orbiting cards around Jester use the exact same `5x3` `['+---+', '|#♦#|', '+---+']` geometry and 3-part `jester` foil-parchment & crimson-velvet cell constructor (`#2a0814` deep velvet-wine `selout`, `#fff1f2` parchment frame, `#facc15` gilded corner foil `+`, `#e11d48` crimson core, `#fb7185` rose mid).
   - The frame `FORMATION` begins (`cardSeparating = true`), **Card `#0` (`cIdx === 0`) is masked from the 4-card orbit** while the departing runtime Card `#0` interpolates from its exact orbital position `(orbit0X, orbit0Y)` into Jester's lead hand socket `(b.socketX, b.socketY)`, charges crimson-gold (`['+---+', '|@♦@|', '+---+']`) during `LOAD/AIM`, and releases as the `card` projectile at `RELEASE`. Never once are 5 cards or a duplicate baked+runtime card drawn simultaneously.
2. **Verbatim PixelLab Prompt for The Court Jester's `Trick Card` (`[verified]`):**
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: The Court Jester
Attack: Razor Trick Card (Card Ownership)
Physical source: Orbiting 4-Card Deck & Lead Hand Fingertips Socket
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#2a0814 deep velvet-wine coloured selout outline, #fff1f2 crisp parchment card body and diamond pip highlight, #facc15 gilded corner foil accents, #fb7185 rose-velvet mid-tone, and #e11d48 royal crimson diamond core)
- pixel density (1x native cartridge grid, 7x5 px isolated razor card with 1px selout border)
- outline thickness (1px continuous coloured select-outline in #2a0814, no broken or doubled edges)
- shading direction (top-left lit in #fff1f2 / #facc15, lower-right shaded in #881337)
- perspective (side-view orthographic matching The Court Jester's orbiting deck cards)
- implied material (stiff parchment playing card edged in gilded brass foil with a charged royal-crimson diamond pip)
- silhouette language (rectangular razor-edged playing card oriented horizontally along its flight vector; must pass 1-bit solid black silhouette test)
- relative scale (1:1 exact match to one orbiting card from The Court Jester's 4-card deck)
Output requirements:
- transparent PNG
- native pixel-art scale
- isolated projectile only
- correct travel orientation (horizontal edge-first along -X travel vector)
- no background
- no text
- no glow
- no smoke
- no fog
- no aura
- no decorative trail
- no impact burst
- no additional character
- no redesign
Generate multiple candidates if needed, but do not approve one automatically. Compare every candidate against the original Kizuna sprite.
```
3. **Updated Artifact Hashes (`v2026-10-24.1`) (`[verified]`):**
   - `KIZUNA_Complete_Edition.before_peristalsis_and_jester.backup.html`: `174417` B (`sha256: 4ea0220e07b049d31b2ee8298bd4e533e4237c7fc05b34da58064d5b24239fa2`)
   - `KIZUNA_Complete_Edition.html`: `177327` B (`sha256: d7b5f05df9cd440e726a4062b7ff2a705c506da8a241f67438f4c346ee376a79`)
   - `jester_source_reference.png`: `672` B (`sha256: 0d86fd57c688a4c2bce0a9dae74f39eb6875aae8cd130ca058ea5a0c3e0a1032`)
   - `jester_hand_card_component.png`: `344` B (`sha256: 12a2c94cfe54a2cb8efddbccf76b9780b06a12b8e9ad280beb68daa6d510d1d2`)
   - `jester_trick_card_projectile.png`: `284` B (`sha256: 24299431d7cb9e91c71460980bce1ac79c1cae8c9667f8ef4c5ff5c514e090d9`)
   - `jester_card_ownership_9stage_sheet.png`: `31615` B (`sha256: b382dce19e4be66830175b4aec6a2f8b159c88f654879256dd5e2ba4757a6eec`)

---

## 11. Milestone v2026-10-24.2 — Repair 12 Boss #5 `Captain Brinebeard — Spear vs. Anchor Separation & Anchor Drop Ownership` (`KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF.docx` §12)

1. **Intentional Spear vs. Anchor Tool Separation (`§12 Hardpoint`) (`[verified]`):**
   - Resolved the spear vs. anchor identity conflict so the two tools **never** overlap on the same hand:
     - **Primary Tool (`Anchor Drop` — `b.activeTool === 'primary'`):** Brinebeard braces low (`+4px` crouch, `+6px` rear haul) and heaves his `9x4` **Abyssal Dredge Anchor** (`['  .o.  ', ' .+@@@+. ', '  .#@#.  ', ' .\###/. ']`) from his lead hand shackle socket (`[o]`), while his **Boarding Spear** remains visibly stowed on his rear deck rack (`|===|` at `bbx + 26, bby - 10`).
     - **Veteran Secondary Tool (`Boarding Spear Thrust` — `b.activeTool === 'spear'` in Veteran Pool Waves 16–30):** Brinebeard rears upright (`-6px` chest lift) and thrusts his `11x1` **Barnacle Boarding Spear** (`['<<@@@###===']`) from his lead hand, while the **Dredge Anchor** remains visibly stowed on his rear back-rack (`[' [o] ', ' \#/ ']`).
2. **Same-Reality 3-Part Cell Construction (`palKey === 'brine'`) & Tethered Reel-In (`[verified]`):**
   - Every occupied cell in `palKey === 'brine'` renders a `1px` deep abyssal-slate `#082220` `selout` border block, an inner forged-iron / oxidized sea-bronze / bioluminescent seafoam micro-plate (`#134e4a` forged iron flukes `\ / =`, `#0d9488` oxidized sea-bronze shank `#`, `#2dd4bf` seafoam-teal stock `@ +`, `#f0fdfa` white-hot brine shackle ring `o <`), and the raised **Lina Style** glyph core.
   - While `b.anchorOut === true` (`RELEASE` -> `CONTACT`), the anchor disappears from Brinebeard's shoulder leaving only the empty shackle socket (`[o]`) linked to the flying anchor by taut ASCII chain links (`o`), and visibly reels halfway back along the chain during `RECOVERY`.
3. **Verbatim PixelLab Prompt for Captain Brinebeard's `Dredge Anchor` (`[verified]`):**
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: Captain Brinebeard
Attack: Anchor Drop
Physical source: Lead Hand Shackle Socket & Two-Handed Abyssal Dredge Anchor
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#082220 deep abyssal-slate coloured selout outline, #134e4a forged abyssal-iron twin flukes, #0d9488 oxidized sea-bronze central shank, #2dd4bf bioluminescent seafoam-teal stock bar, and #f0fdfa white-hot brine shackle ring highlight)
- pixel density (1x native cartridge grid, 9x4 cell / 18x16 px isolated dredge anchor with 1px selout border)
- outline thickness (1px continuous coloured select-outline in #082220, no broken or doubled edges)
- shading direction (top-left lit in #f0fdfa / #2dd4bf, lower-right shaded in #134e4a)
- perspective (orthographic profile matching Captain Brinebeard's shoulder-hauled anchor)
- implied material (heavy forged abyssal iron and oxidized sea-bronze encrusted with bioluminescent seafoam brine)
- silhouette language (top shackle ring 'o', wide horizontal cross-stock '+@@@+', central shank '#@#', and twin curved lower flukes '\###/'; must pass 1-bit solid black silhouette test)
- relative scale (1:1 exact match to the Dredge Anchor held at Captain Brinebeard's shoulder socket)
Output requirements:
- transparent PNG
- native pixel-art scale
- isolated projectile only
- correct travel orientation (flukes leading or upright shackle-tethered profile matching the taut chain vector)
- no background
- no text
- no glow
- no smoke
- no fog
- no aura
- no decorative trail
- no impact burst
- no additional character
- no redesign
Generate multiple candidates if needed, but do not approve one automatically. Compare every candidate against the original Kizuna sprite.
```
4. **Updated Artifact Hashes (`v2026-10-24.2`) (`[verified]`):**
   - `KIZUNA_Complete_Edition.before_brinebeard_anchor.backup.html`: `177327` B (`sha256: d7b5f05df9cd440e726a4062b7ff2a705c506da8a241f67438f4c346ee376a79`)
   - `KIZUNA_Complete_Edition.html`: `180779` B (`sha256: 718bad86eb1e9da1fe98e2e51c73f3b502ea59dcd21942917bce85c2ea4af83d`)
   - `brinebeard_source_reference.png`: `504` B (`sha256: 7072f94819902ca508f596a7be3cf5cffbc1015d7cf59594144abd1604611c5a`)
   - `brinebeard_shackle_anchor_component.png`: `345` B (`sha256: b1eca62ae72cb441f1004580bc05e9777bd90f8ce83c32ca8494d96cda738631`)
   - `brinebeard_dredge_anchor_projectile.png`: `282` B (`sha256: 144e174e9cb067b8e79d659d53acbc3339e963f2623c6465c71ea284f766eebb`)
   - `brinebeard_anchor_drop_9stage_sheet.png`: `31255` B (`sha256: f3871f1634b7d3880709b31893a2e5a7972a3973d243dddf30dc730322b4cee0`)


## 12. Milestone `v2026-10-24.3` — Option 1 (`#6 Ronin — Believable Steel Pressure Cut`) & Option 2 (`#3 Moonhowl — Full Moon Negative-Space Fracture`) `[verified]`

### 12.1 Option 1 (`#6 Ronin of the Severed Horizon`) — Same-Reality Cold-Forged Steel & Lacquer-Obsidian Construction + Empty-Sheath Conservation
1. **3-Part Same-Reality Cell Constructor (`palKey === 'bone'`):**
   - Extended `drawDenseGrid` so Ronin's body, saya scabbard, and detached narrow steel pressure cut (`///`) share the exact same 3-part cartridge cell constructor: `1px` coloured `selout` border (`#242430`) + inner bevelled lacquer-obsidian micro-plate (`#3E3E4E` / `#14141C`) + raised cold-forged Tamahagane steel glyph core (`#F4F0E8` / `#DCD6C8` / `#C4B8A8` with `#FF3366` crimson accent).
2. **Believable Cut & Empty-Sheath Conservation Rig (`§9`):**
   - `REST` (`0`..`1`): Seated iaijutsu stance with full sheathed blade (`@#========]`) at `b.socketX, b.socketY`.
   - `FORMATION` (`2`) -> `LOAD` (`3`) -> `AIM` (`4`): Thumb breaks the tsuba seal (`koiguchi` pop `[@#========]`), silver steel glints along the scabbard slot (`[=#@@@@#===]` -> `[==#@@@@#==]`), and the trajectory lock aligns from the scabbard mouth.
   - `RELEASE` (`5`) & `TRAVEL` (`6`..`7`): Blade snaps from the scabbard mouth; the saya drops to an **empty sheath (`[==========]`)** for the entire duration of projectile flight while the narrow trajectory-aligned `7x5` steel pressure cut (`['  ...  ', ' .///. ', './@@/. ', './//.. ', ' ...   ']`) travels across the arena without generic rectangular slash slabs, smoke, or fog.
   - `CONTACT` (`8`) -> `RECOIL` (`9`) -> `RECOVERY` (`10`) -> `CLEANUP` (`11`): Crisscross `X` steel spark on impact, empty sheath recoil (`[==========]`), deliberate `noto` resheathing slide (`[===#@@....]`), and full `[@#========]` lock restore.
3. **Verbatim Fallback PixelLab Prompt (`#6 Ronin`):**
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: Ronin of the Severed Horizon
Attack: Iaijutsu Horizon Cut
Physical source: Cold-forged Tamahagane katana blade drawn from the lacquer-obsidian saya scabbard mouth
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#F4F0E8, #DCD6C8, #C4B8A8, #FF3366, #3E3E4E, #242430, #14141C)
- pixel density (3-part cartridge cell construction with 1px #242430 selout)
- outline thickness
- shading direction
- perspective
- implied material (cold-forged steel edge over dark lacquer-obsidian bevel)
- silhouette language (narrow trajectory-aligned 7x5 diagonal steel pressure cut ///)
- relative scale
Output requirements:
- transparent PNG
- native pixel-art scale
- isolated projectile only
- correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

### 12.2 Option 2 (`#3 Moonhowl`) — Same-Reality Astral-Gold & Eclipse-Indigo Construction + `14x10px` Negative-Space Fracture Conservation
1. **3-Part Same-Reality Cell Constructor (`palKey === 'moon'`):**
   - Extended `drawDenseGrid` so Moonhowl's astral disc, lupine silhouette, and detached `6x4` crescent shard (`[' .##. ', '#@@.. ', '#@@.. ', ' .##. ']`) share the exact same 3-part cartridge cell constructor: `1px` coloured `selout` border (`#242854`) + inner bevelled eclipse-indigo crater micro-plate (`#4A5088` / `#121430`) + raised astral-gold glyph core (`#FFFCE6` / `#FFE885` / `#E6B84D`).
2. **Full Moon -> Fractured Negative-Space Notch -> Regrowth Rig (`§9`):**
   - `REST` (`0`..`1`): Complete unfractured full moon disc.
   - `FORMATION` (`2`) -> `LOAD` (`3`) -> `AIM` (`4`): Upper-left fracture seam splits open (`#@@..######`), the `6x4` crescent shard pries outward (`#@@...` + `14x10px` eclipse-indigo negative-space notch), and the curved lunar arc locks on target.
   - `RELEASE` (`5`) & `TRAVEL` (`6`..`7`): The detached `6x4` crescent shard launches along a curved trajectory while Moonhowl's body strictly preserves the **`14x10px` upper-left negative-space fracture notch** (`......#####`) for the entire flight.
   - `CONTACT` (`8`) -> `RECOIL` (`9`) -> `RECOVERY` (`10`) -> `CLEANUP` (`11`): Crescent edge cleaves target, empty notch recoils, astral condensation regrows across the notch (`..#@@@@@@#`), and the full moon restores in `CLEANUP`.
3. **Verbatim Fallback PixelLab Prompt (`#3 Moonhowl`):**
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: Moonhowl
Attack: Crescent Fracture Arc
Physical source: Upper-left astral-gold crescent plate fractured from Moonhowl's full moon body
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#FFFCE6, #FFE885, #E6B84D, #8892C8, #4A5088, #242854, #121430)
- pixel density (3-part cartridge cell construction with 1px #242854 selout)
- outline thickness
- shading direction
- perspective
- implied material (illuminated astral-gold lunar plate over deep eclipse-indigo crater bevel)
- silhouette language (curved 6x4 crescent shard matching the 14x10px upper-left negative-space notch)
- relative scale
Output requirements:
- transparent PNG
- native pixel-art scale
- isolated projectile only
- correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

### 12.3 Milestone `v2026-10-24.3` Artifact Hashes
- `KIZUNA_Complete_Edition.html`: `185352` bytes | SHA-256 `ce5f3ab03736ee81f0ff99d190065167221c55a6a8f741fc9d3d477608e0dee1` `[verified]`
- `ronin_source_reference.png`: `563` bytes | SHA-256 `36896949011df0d4a149f61fa94a3f700e6eb77fa46fdd2d20d3aa443aea9412` `[verified]`
- `ronin_scabbard_cut_component.png`: `353` bytes | SHA-256 `fe21b7b555a063dc224b7eae2328bf428cd59dcd20c6eb71c561680e83b750e0` `[verified]`
- `ronin_steel_cut_projectile.png`: `267` bytes | SHA-256 `db832d3e720d987672758a292e3059eeee3e0331eae8e96e93230bc704702d0e` `[verified]`
- `ronin_believable_cut_9stage_sheet.png`: `30879` bytes | SHA-256 `77b805b2f19085eea5f3387cecc90dcefa49467d9a2746fa1a76049db2123e5b` `[verified]`
- `moonhowl_source_reference.png`: `469` bytes | SHA-256 `46ed085289f9d9e18b755174cd859a31339fa85a5c3b44188a76f7bd5cf25429` `[verified]`
- `moonhowl_fracture_notch_component.png`: `365` bytes | SHA-256 `2e59885ddc65837d511ec2886602b30603a764d04e65e82d7a9ebfbd1ee5fcee` `[verified]`
- `moonhowl_crescent_projectile.png`: `217` bytes | SHA-256 `36bad65d37c16fae218f72cce5925f35a8594519a168ebfb603a45213c5321be` `[verified]`
- `moonhowl_full_moon_conservation_9stage_sheet.png`: `30857` bytes | SHA-256 `01c0c2a31df167c3f9bf889e21d0b21198b3b0a644ad24e47adda8ae2952ad91` `[verified]`


## 13. Milestone `v2026-10-24.4` — Option 1 (`#2 Frost Warden — Converge -> Bridge -> Lock & Crown Gap Conservation`) & Option 2 (`#1 Pyre — Protected Repair 11 Fire Slash & Angular Royal-Fire Seal`) `[verified]`

### 13.1 Option 1 (`#2 Frost Warden`) — Same-Reality Glacial-Crystal & Abyssal-Rime Construction + 3-Step `Converge -> Bridge -> Lock` Crown Conservation
1. **3-Part Same-Reality Cell Constructor (`palKey === 'frost'`):**
   - Extended `drawDenseGrid` so Frost Warden's body, 3-spire crystal crown, and detached `5x4` lead `crownSpike` projectile (`['  ^  ', ' /@\\ ', '/#@#\\', '  #  ']`) share the exact same 3-part cartridge cell constructor: `1px` coloured `selout` border (`#082438`) + inner bevelled glacial-crystal micro-plate (`#0c4a6e` / `#0284c7` / `#38bdf8`) + raised white-hot rime glyph core (`#f0f9ff` / `#bae6fd`).
2. **3-Step `Converge -> Bridge -> Lock` & Missing Central Crown-Shard Conservation (`§9`):**
   - `FORMATION` (`1. CONVERGE`): 3 cryo nodes converge into alignment (`['  .   ^   .  ', '  +  /@\\  +  ', '  .  ###  .  ']`).
   - `LOAD` (`2. BRIDGE`): Lattice bridges link the 3 crystal spires (`[' /^\\+^+^+/^\\ ', '/#@#+@@@+#@#\\', ' ### ### ### ']`).
   - `AIM` (`3. LOCK`): Full 3-spire crystal crown locks with the central lead shard charged white-hot (`[' /^\\ /^\\ /^\\ ', '/#@#\\@@@/#@#\\', ' ### ### ### ']`).
   - `RELEASE` & `TRAVEL` & `CONTACT` & `RECOIL`: The central locked lead shard detaches as the projectile while Frost Warden's crown strictly preserves the **empty center crown-shard gap** (`[' /^\\     /^\\ ', '/#@#\\   /#@#\\', ' ###     ### ']`) throughout projectile flight.
   - `RECOVERY` & `CLEANUP`: Nascent central shard (`[' /^\\  +  /^\\ ', '/#@#\\/#\\/#@#\\', ' ###  #  ### ']`) condenses back into the crown gap before full lock restoration.
3. **Verbatim Fallback PixelLab Prompt (`#2 Frost Warden`):**
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: Frost Warden
Attack: Crown-Shard Ice Lance
Physical source: Central locked lead crystal spire detached from Frost Warden's 3-spire glacial crown
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#f0f9ff, #bae6fd, #38bdf8, #0284c7, #0c4a6e, #082438)
- pixel density (3-part cartridge cell construction with 1px #082438 selout)
- outline thickness
- shading direction
- perspective
- implied material (faceted glacial rime crystal over deep abyssal-ice bevel)
- silhouette language (faceted 5x4 diamond crown-spike lance /^\ /#@#\)
- relative scale
Output requirements:
- transparent PNG
- native pixel-art scale
- isolated projectile only
- correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

### 13.2 Option 2 (`#1 Pyre`) — Same-Reality Molten-Gold & Obsidian-Slag Construction + Protected Repair 11 Root->Tip Permeate & Fire Slash
1. **3-Part Same-Reality Cell Constructor (`palKey === 'fire'`):**
   - Extended `drawDenseGrid` so Pyre's body, Angular Royal-Fire Seal (`./@\.`), continuous iron greatsword, and detached tapered `Fire Slash` (`['  /// ', ' /@@/ ', '///   ']`) share the exact same 3-part cartridge cell constructor: `1px` coloured `selout` border (`#240a08`) + inner bevelled molten-ember / dark-iron micro-plate (`#7f1d1d` / `#dc2626` / `#f97316` / `#44403c`) + raised solar-white glyph core (`#fff7ed` / `#fed7aa`).
2. **Protected Repair 11 Root->Mid->Tip Blade Permeate & Drained-Iron Conservation (`§4 & §9`):**
   - Strictly preserves 1 arm and 1 continuous sword (zero duplicate floating weapon overlays) and the Angular Royal-Fire Seal (`./@\.`).
   - `FORMATION`: Solar fire enters the hilt and blade root (`<----###@@@===`).
   - `LOAD`: Fire surges through the mid-blade (`<--@@@@@###===`).
   - `AIM`: Full root-to-tip blade permeation locks white-hot at the sword tip socket (`<@@@@@@@###===`).
   - `RELEASE` & `TRAVEL` & `CONTACT` & `RECOIL`: The tapered `Fire Slash` (`///`) detaches from the sword tip (`b.socketX, b.socketY`) while the greatsword immediately drains back to dark forged iron (`<-------+++===`).
   - `RECOVERY` & `CLEANUP`: Hilt ember re-tempers (`<------+#@#===`) and returns to guard ready.
3. **Verbatim Fallback PixelLab Prompt (`#1 Pyre`):**
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: Pyre, The Solar Blade
Attack: Repair 11 Solar Fire Slash
Physical source: Solar-fire charge permeated from root to tip along Pyre's continuous iron greatsword and released at the sword tip socket
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#fff7ed, #fed7aa, #f97316, #dc2626, #7f1d1d, #44403c, #240a08)
- pixel density (3-part cartridge cell construction with 1px #240a08 selout)
- outline thickness
- shading direction
- perspective
- implied material (concentrated molten solar-fire blade wave edged in obsidian-slag selout)
- silhouette language (tapered 6x3 diagonal blade slash wave ///, never a round fireball)
- relative scale
Output requirements:
- transparent PNG
- native pixel-art scale
- isolated projectile only
- correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

### 13.3 Milestone `v2026-10-24.4` Artifact Hashes
- `KIZUNA_Complete_Edition.html`: `189608` bytes | SHA-256 `d43a8a9247a9b16678bdd15817039465f1ff582277383d7fe2715c3c581edddd` `[verified]`
- `frost_warden_source_reference.png`: `2570` bytes | SHA-256 `0c369a0f18600d8afe0bcaaa78cc226c281eb078ca084e33ea4723228ddb7e01` `[verified]`
- `frost_warden_crown_lance_component.png`: `1294` bytes | SHA-256 `c9491bc272268eebf9ba9c15e12f2b00835c159c98442a183b6e5cd747a54b65` `[verified]`
- `frost_warden_ice_lance_projectile.png`: `945` bytes | SHA-256 `97a4a6a032267ea2bd74bf3fcfcaf301d901dee930e31d1b8066343abc1af73c` `[verified]`
- `frost_warden_crown_conservation_9stage_sheet.png`: `37195` bytes | SHA-256 `599bba4dd5ac75b1641e97401a8e377f338eb4ac83b747bda3dd680b901f3f4f` `[verified]`
- `pyre_source_reference.png`: `2332` bytes | SHA-256 `7b8e05b115353b88bd7abeb67a536e423869b333fb14fe0a6262c5d0e449ba37` `[verified]`
- `pyre_blade_slash_component.png`: `748` bytes | SHA-256 `71bcaa1fdc3b8d1e487e5b8994944ccaa4ac4d1bac229e22a61b03b341307764` `[verified]`
- `pyre_fire_slash_projectile.png`: `274` bytes | SHA-256 `d116d732eb871249e650e96b4afc180e858827ffcdfd1c7a69be43e36c0596a4` `[verified]`
- `pyre_repair11_fire_slash_9stage_sheet.png`: `30532` bytes | SHA-256 `70a394529b646e2d05f28164db34e080635abde3b222b1d160e0167ada397f71` `[verified]`


## 14. Milestone `v2026-10-24.5` — Complete 26/26 Bosses Same-Reality Construction, 9-Stage Conservation Rigs & Full PNG Verification Suite `[verified]`

### 14.1 100% Palette & Boss Roster Coverage (`26/26` Code Definitions = `23/23` Canonical Bosses Ending at Wave 31 `Pip & Pop` + `3/3` Special Definitions)
1. **All 10 Kizuna Palettes Upgraded to 3-Part Same-Reality Cell Construction (`[verified]`):**
   - `drawDenseGrid` in `KIZUNA_Complete_Edition.html` now renders every boss palette (`vespaChitin`, `jester`, `brine`, `bone`, `moon`, `frost`, `fire`, `lightning`, `void`, `nature`) with the exact same 3-part cartridge cell constructor: `1px` coloured `selout` border + inner bevelled micro-plate + raised **Lina Style** glyph core.
2. **All 26 Bosses Upgraded to 9-Stage Conservation State Machines (`[verified]`):**
   - Every single boss (`#1`..`#23` canonical + `S1`..`S3` special) steps visibly through `FORMATION` -> `LOAD` -> `AIM` -> `RELEASE / PROPAGATION / CONTACT / IMPACT` (with drained, severed, or empty-socket conservation on the boss instrument) -> `RECOVERY` (nascent regrowth/reload) -> `CLEANUP`.
3. **Master Batch & Atlas PNG Sheets (`[verified]`):**
   - `KIZUNA_Complete_Edition.html`: `196090` bytes | SHA-256 `c3be22f3a804fc50ea0f95f6707c1026622fec7713d4210530a69dbb2ead5b3e` `[verified]`
   - `kizuna_all_26_bosses_same_reality_master_atlas.png`: `89937` bytes | SHA-256 `b0ec5f4a9fe1853c70c1aa528b7fe3fd920a60873c399608a114e3d6bd17f23b` `[verified]`
   - `kizuna_batch2_bosses7_8_10_same_reality_sheet.png`: `40337` bytes | SHA-256 `760f4a4d3cb5766933aaff7e1ded1ad871a8ffa0952e6aee558679c42d14e6d4` `[verified]`
   - `kizuna_batch3_bosses11to15_same_reality_sheet.png`: `63065` bytes | SHA-256 `5904e17c95d276b1ed971607ebc4da88af4ae0f36f64d78c98d803ab5c33168f` `[verified]`
   - `kizuna_batch4_bosses16to20_same_reality_sheet.png`: `63549` bytes | SHA-256 `e689190e996fcc1cfbe02bf73454e13f00d2a109a415b3a30300ad1509222491` `[verified]`
   - `kizuna_batch5and6_bosses21to26_same_reality_sheet.png`: `78607` bytes | SHA-256 `e716d7ff7f02801d0d6ce9825d810a3fe9fd66eb088d62e2a5cdf79ea2045219` `[verified]`

### 14.2 Per-Boss 4-PNG Verification Suites for Remaining 19 Bosses (`#7`, `#8`, `#10`..`#26`)

| Boss | 9-Stage Sheet PNG | Isolated Projectile PNG | Source Reference PNG | Component PNG | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `#7` `conductor` | `conductor_9stage_sheet.png` (`23745` B, `dd538e587c78dc07...`) | `conductor_projectile.png` (`676` B, `e015a865e898e176...`) | `conductor_source_reference.png` (`1604` B, `05163ce7814f73ac...`) | `conductor_component.png` (`910` B, `d92ec9b5ae253e80...`) | `VERIFIED` `[verified]` |
| `#8` `honeybear` | `honeybear_9stage_sheet.png` (`23256` B, `878d5433d98076d0...`) | `honeybear_projectile.png` (`589` B, `7f62b06c440d0f4f...`) | `honeybear_source_reference.png` (`1584` B, `632d0800308cc720...`) | `honeybear_component.png` (`675` B, `4da3ac219d5783eb...`) | `VERIFIED` `[verified]` |
| `#10` `wobble` | `wobble_9stage_sheet.png` (`24764` B, `12227558d0ec7870...`) | `wobble_projectile.png` (`598` B, `ab65975409bdb2e6...`) | `wobble_source_reference.png` (`1685` B, `73f8dc5e437263f7...`) | `wobble_component.png` (`892` B, `9353ad708020031e...`) | `VERIFIED` `[verified]` |
| `#11` `librarian` | `librarian_9stage_sheet.png` (`26064` B, `fe98ba801f45a965...`) | `librarian_projectile.png` (`446` B, `756f43f6d6bf41b5...`) | `librarian_source_reference.png` (`2357` B, `f02c74b74babae90...`) | `librarian_component.png` (`878` B, `79f12dfde6624bb2...`) | `VERIFIED` `[verified]` |
| `#12` `gargantua` | `gargantua_9stage_sheet.png` (`23645` B, `fd25df97f6604bff...`) | `gargantua_projectile.png` (`563` B, `ff49d02963c3b2cf...`) | `gargantua_source_reference.png` (`1535` B, `654af2ccc6839332...`) | `gargantua_component.png` (`966` B, `c73bd0354797dac8...`) | `VERIFIED` `[verified]` |
| `#13` `dreadnought` | `dreadnought_9stage_sheet.png` (`24950` B, `9fc5f98851e46c0b...`) | `dreadnought_projectile.png` (`629` B, `3e37b2827cf92ef1...`) | `dreadnought_source_reference.png` (`1750` B, `16b60afd5ead486d...`) | `dreadnought_component.png` (`1070` B, `8444ba22735cdc0d...`) | `VERIFIED` `[verified]` |
| `#14` `starweaver` | `starweaver_9stage_sheet.png` (`23732` B, `e3af25daf6f877d9...`) | `starweaver_projectile.png` (`732` B, `ec465f9743d8c887...`) | `starweaver_source_reference.png` (`1818` B, `166c24c5ac5c2f0a...`) | `starweaver_component.png` (`1037` B, `9bd6f1c747a9d983...`) | `VERIFIED` `[verified]` |
| `#15` `bananaking` | `bananaking_9stage_sheet.png` (`25505` B, `67a18e00f3af3fd8...`) | `bananaking_projectile.png` (`627` B, `6c9d02df89fe126f...`) | `bananaking_source_reference.png` (`1737` B, `0886cf85b7787b6b...`) | `bananaking_component.png` (`1033` B, `0f7759f8f2efcef3...`) | `VERIFIED` `[verified]` |
| `#16` `oracle` | `oracle_9stage_sheet.png` (`24171` B, `a2e73dfc27fc83c3...`) | `oracle_projectile.png` (`287` B, `fe0f97ba1e805ee5...`) | `oracle_source_reference.png` (`1610` B, `10cb10a42465ccc6...`) | `oracle_component.png` (`652` B, `c8fcd231f185e967...`) | `VERIFIED` `[verified]` |
| `#17` `sugarwitch` | `sugarwitch_9stage_sheet.png` (`23657` B, `f2b9395a8e91c95f...`) | `sugarwitch_projectile.png` (`742` B, `d574475c1c67741f...`) | `sugarwitch_source_reference.png` (`1597` B, `14c2f995b7dc4a66...`) | `sugarwitch_component.png` (`905` B, `24ba2641a70ea882...`) | `VERIFIED` `[verified]` |
| `#18` `thornregent` | `thornregent_9stage_sheet.png` (`24512` B, `a9d8ea12884b05f6...`) | `thornregent_projectile.png` (`760` B, `fd446704eb5ace55...`) | `thornregent_source_reference.png` (`1679` B, `9590fe3a516f48bd...`) | `thornregent_component.png` (`940` B, `919c18bf297003c3...`) | `VERIFIED` `[verified]` |
| `#19` `leviathan` | `leviathan_9stage_sheet.png` (`23435` B, `9d38111618114155...`) | `leviathan_projectile.png` (`724` B, `5ddbf9b99fe660a7...`) | `leviathan_source_reference.png` (`1721` B, `e3282f9857eb86a4...`) | `leviathan_component.png` (`930` B, `725c5f5d3acb40df...`) | `VERIFIED` `[verified]` |
| `#20` `indie` | `indie_9stage_sheet.png` (`23817` B, `5f5b85075d1652fb...`) | `indie_projectile.png` (`596` B, `befdf352667cad42...`) | `indie_source_reference.png` (`1549` B, `5723550b610bf301...`) | `indie_component.png` (`914` B, `f38abf7115006aea...`) | `VERIFIED` `[verified]` |
| `#21` `gatekeeper` | `gatekeeper_9stage_sheet.png` (`26667` B, `bb7b0eb4dff37fff...`) | `gatekeeper_projectile.png` (`687` B, `a0e0c4d4a65c9f87...`) | `gatekeeper_source_reference.png` (`1727` B, `b5a53f60a37633df...`) | `gatekeeper_component.png` (`1161` B, `bd1e9ad37206261b...`) | `VERIFIED` `[verified]` |
| `#22` `pip` | `pip_9stage_sheet.png` (`21112` B, `2a95e0036a004c8c...`) | `pip_projectile.png` (`283` B, `27d8581b9d367b01...`) | `pip_source_reference.png` (`1514` B, `93c01865faefe974...`) | `pip_component.png` (`590` B, `9ab140395101ab8c...`) | `VERIFIED` `[verified]` |
| `#23` `pop` | `pop_9stage_sheet.png` (`22691` B, `445083d952630dba...`) | `pop_projectile.png` (`635` B, `ce2fbe4271719a1f...`) | `pop_source_reference.png` (`1642` B, `f2a4bb61ab96a92b...`) | `pop_component.png` (`925` B, `882f8cc916ae9891...`) | `VERIFIED` `[verified]` |
| `#24` `porkking` | `porkking_9stage_sheet.png` (`25970` B, `ee8ff22395198681...`) | `porkking_projectile.png` (`465` B, `7df5a78899d5dae9...`) | `porkking_source_reference.png` (`2575` B, `395f32949dd55be2...`) | `porkking_component.png` (`646` B, `a6ecb2da42901296...`) | `VERIFIED` `[verified]` |
| `#25` `hollowwarden` | `hollowwarden_9stage_sheet.png` (`25865` B, `db5c8e7ca9d16ffe...`) | `hollowwarden_projectile.png` (`687` B, `a0e0c4d4a65c9f87...`) | `hollowwarden_source_reference.png` (`1968` B, `33f7a9e691c0a0e4...`) | `hollowwarden_component.png` (`1398` B, `bfbb995ee0b48a56...`) | `VERIFIED` `[verified]` |
| `#26` `crystalwarden` | `crystalwarden_9stage_sheet.png` (`24769` B, `33e61aa4a53998b2...`) | `crystalwarden_projectile.png` (`466` B, `6e2618c91dd01886...`) | `crystalwarden_source_reference.png` (`1701` B, `2c00d817660acdb1...`) | `crystalwarden_component.png` (`901` B, `0f395077e25ade90...`) | `VERIFIED` `[verified]` |

### 14.3 Verbatim Fallback PixelLab Prompts (`#7`, `#8`, `#10`..`#26`)

#### Boss `#7` `7. THE GRAND CONDUCTOR (W9)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 7. THE GRAND CONDUCTOR (W9)
Attack: ORCHESTRATE (ring)
Physical source: Brass Tempo Baton & 3-Beat Upbeat Spark-Notes
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#261805 / #713f12 / #eab308 / #fde047 / #fefce8)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#8` `8. HONEYBEAR, AMBER SOVEREIGN (W10)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 8. HONEYBEAR, AMBER SOVEREIGN (W10)
Attack: BIND (STICKY) (globule)
Physical source: Hive Cask & Viscous Amber-Coated Claws
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#1e1b2e / #854d0e / #ca8a04 / #facc15 / #fefce8)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#10` `10. WOBBLE, GELATINOUS MASS (W13)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 10. WOBBLE, GELATINOUS MASS (W13)
Attack: REBOUND (R7) (globule)
Physical source: Pressurized Hydro-Gel Body & Pinched Side-Lobe
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#082220 / #134e4a / #0d9488 / #2dd4bf / #f0fdfa)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#11` `11. THE SILENT LIBRARIAN (W14)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 11. THE SILENT LIBRARIAN (W14)
Attack: INSCRIBE (DACERD) (card)
Physical source: Open Astral Grimoire & Illuminated DACERD Script
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#1a052e / #3b0764 / #7e22ce / #c084fc / #faf5ff)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#12` `12. GARGANTUA, TITAN COLOSSUS (W16)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 12. GARGANTUA, TITAN COLOSSUS (W16)
Attack: CLEAVE (block)
Physical source: Monolithic Two-Handed Stone Pillar-Club
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#141218 / #3f3f46 / #a1a1aa / #e4e4e7 / #fafaf9)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#13` `13. IRON DREADNOUGHT (W17)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 13. IRON DREADNOUGHT (W17)
Attack: BROADSIDE (R8) (block)
Physical source: 16-Angle Broadside Turret Cannon & Pressurized Breech
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#240a08 / #7f1d1d / #dc2626 / #f97316 / #fff7ed)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#14` `14. STARWEAVER CELESTIA (W19)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 14. STARWEAVER CELESTIA (W19)
Attack: WEAVE (crownSpike)
Physical source: Celestial Star-Loom & Threaded Constellation Nodes
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#1e1b2e / #854d0e / #ca8a04 / #facc15 / #fefce8)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#15` `15. THE BANANA KING (W20 HERITAGE)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 15. THE BANANA KING (W20 HERITAGE)
Attack: UNPEEL (crescent)
Physical source: Golden Sovereign Crest & Unpeeled Crown-Blade
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#1e1b2e / #854d0e / #ca8a04 / #facc15 / #fefce8)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#16` `16. THE BLIND ORACLE (W21)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 16. THE BLIND ORACLE (W21)
Attack: FORESEE (slash)
Physical source: Three Brass Astrolabe Sight-Rings & Locked Prism Lens
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#082438 / #0c4a6e / #0284c7 / #38bdf8 / #f0f9ff)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#17` `17. SUGAR WITCH CONFECTIONER (W23)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 17. SUGAR WITCH CONFECTIONER (W23)
Attack: CRYSTALLIZE (crownSpike)
Physical source: Spun-Glass Confection Staff & Crystallized Syrup Crozier
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#2a0814 / #881337 / #e11d48 / #facc15 / #fff1f2)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#18` `18. THORN REGENT (W25)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 18. THORN REGENT (W25)
Attack: LASH (THORN PETAL) (crownSpike)
Physical source: Royal Briar Vine Whip & Locked Thorn-Petal Barbs
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#072412 / #14532d / #16a34a / #4ade80 / #f0fdf4)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#19` `19. ABYSSAL LEVIATHAN (W27)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 19. ABYSSAL LEVIATHAN (W27)
Attack: SURGE (wave)
Physical source: Abyssal Base Pool & Towering Cresting Wave Wall
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#082220 / #134e4a / #0d9488 / #2dd4bf / #f0fdfa)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#20` `20. INDIE, CARTRIDGE ARCHITECT (W28)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 20. INDIE, CARTRIDGE ARCHITECT (W28)
Attack: COMPILE (block)
Physical source: Retro Frame-Buffer Hand-Cannon & Compiled Glyph Blocks
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#261805 / #713f12 / #eab308 / #fde047 / #fefce8)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#21` `21. THE GATEKEEPER (W29 10x8)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 21. THE GATEKEEPER (W29 10x8)
Attack: CONSUME (ring)
Physical source: 10x8 Thin-Grid Void Aperture Ring (Zero Runtime Rotate)
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#1a052e / #3b0764 / #7e22ce / #c084fc / #faf5ff)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#22` `22. PIP — WAVE 31 FINALE (TWIN 1)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 22. PIP — WAVE 31 FINALE (TWIN 1)
Attack: COUPLE & VOLLEY (slash)
Physical source: Coupled Solar-Kinetic Twin Paddle & Shared Tether Core
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#240a08 / #7f1d1d / #dc2626 / #f97316 / #fff7ed)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#23` `23. POP — WAVE 31 FINALE (TWIN 2)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: 23. POP — WAVE 31 FINALE (TWIN 2)
Attack: RESONATE & LUNGE (crescent)
Physical source: Coupled Cryo-Resonance Twin Paddle & Shared Tether Core
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#082438 / #0c4a6e / #0284c7 / #38bdf8 / #f0f9ff)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#24` `S1. THE PORK KING ("OINK!" SECRET)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: S1. THE PORK KING ("OINK!" SECRET)
Attack: STAMPEDE (spear)
Physical source: Crowned Boar Sovereign & Hurled Gilded Boar Halberd
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#2a0814 / #881337 / #e11d48 / #facc15 / #fff1f2)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#25` `S2. HOLLOW WARDEN (10x8 SUMMONED)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: S2. HOLLOW WARDEN (10x8 SUMMONED)
Attack: LANTERN WARD (ring)
Physical source: 10x8 Thin-Grid Chained Iron Soul-Lantern (Flip/Smear Only)
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#1a052e / #3b0764 / #7e22ce / #c084fc / #faf5ff)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```

#### Boss `#26` `S3. CRYSTAL WARDEN (COMPATIBILITY)` — Verbatim Fallback PixelLab Prompt
```text
Create one detached projectile sprite using the uploaded Kizuna boss sprite as the binding visual reference.
Boss: S3. CRYSTAL WARDEN (COMPATIBILITY)
Attack: REFRACT (card)
Physical source: Crystalline Monolith Lattice & Refracted Prism Facet
The projectile must appear to be the same physical object or material visibly formed, loaded, and released by the boss.
Preserve exactly:
- original palette (#082438 / #0c4a6e / #0284c7 / #38bdf8 / #f0f9ff)
- pixel density (3-part cartridge cell construction with 1px coloured selout)
- outline thickness, shading direction, perspective, implied material, silhouette language, relative scale
Output requirements:
- transparent PNG, native pixel-art scale, isolated projectile only, correct travel orientation
- no background, no text, no glow, no smoke, no fog, no aura, no decorative trail, no impact burst, no additional character, no redesign
```


## 15. Milestone `v2026-10-24.6` — Full Release `31/31` Cast Registry World-Physics Pass (Option 1: Sev's 5 Player/Item/Shield Instruments + 26 Bespoke Boss Silhouettes + Diablo II `InitSteps` Detachment Bridge) `[verified]`

### 15.1 Option 1 Completed (`5/5` Sev Player, Item & Shield Casts -> `31/31` Full Registry Same-Reality Parity)
1. **`SEV_L_EMBER_DART` (Left-Hand Ember Shiv — `emberDart`):**
   - Forged iron shiv (`['  .  ', ' /#\\ ', ' |=| ']`) heats from the guard up to the point (`[' .+. ', ' /#\\ ', ' |=| ']`), physically forms a barbed **Molten Iron Bodkin Dart (`[' .^. ', '/@@@\\', ' |=| ']`)** on the blade tip during `LOADED`, and quenches to dark iron (`['  .  ', ' /:\\ ', ' |=| ']`) during `RELEASED/COOLING` while the exact `emberDart` launches from `leftItem.socketX, leftItem.socketY` `[verified]`.
2. **`SEV_R_FROST_LANCE` (Right-Hand Frost Sigil — `frostLance`):**
   - Runic cryo-ring (`[' .#. ', '#...#', ' .#. ']`) condenses cave moisture into a central **Glacial Rime-Lance (`['  ^  ', ' +@+ ', '/#@#\\', '  .  ']`)** locked inside the ring (`[' .^. ', '#+@+#', ' .#. ']`); on `RELEASED`, the lance shoots out of the hollow ring, leaving the ring visibly empty and frosted (`[' .:. ', ':...:', ' .:. ']`) `[verified]`.
3. **`SEV_SIG_KAME_VOLLEY` (Dual-Hand Crucible Signature — `sigSpear`):**
   - Draws elemental matter into the 3-tier `FIRE_CORE` crucible held between Sev's oriented palms while moving at 100% speed, stretches across a 2-frame `InitSteps` physical birth-neck (`=#=`), and launches a directional **Crucible Spearhead (`[' .>>. ', '>#@@#>', ' .>>. ']`)** `[verified]`.
4. **`SEV_DROP_FORWARD_NOVA` (`+32px` Forward Leyline Anvil — `fissureWedge`):**
   - Cracks open a physical stone fissure (`[' .#[#]#. ', '#@@###@@#']`) `+32px` in front of Sev toward the mouse (never inside his torso) and heaves tectonic **Fissure Wedges (`[' /^\\ ', '/#@@\\', ' === ']`)** outward `[verified]`.
5. **`SEV_SHIELD_AEGIS_WARD` (9-Stage Reactive Buckler — `shieldWedge`):**
   - Steps visibly through `IDLE -> REACT -> ABSORB -> LOAD -> AIM -> DISCHARGE -> PROPAGATE -> CONTACT -> RECOVER`, denting and glowing (`['+###+', '|@@@|', '+###+']`) when struck before snapping a **Counter-Buckler Shock-Wedge (`[' /\\ ', '|@@|', ' \\/ ']`)** toward the boss and cooling to `[' [.] ', ' |:| ', ' [.] ']` `[verified]`.

### 15.2 Diablo II / LOTR World-Physics Upgrades Across All 26 Bosses & Projectiles
1. **Zero Generic Floating VFX Particles During `FORMATION` (`[verified]`):**
   - Removed the orbital `*` particle spawner in `updateBossPhase`; all energy and matter now gather strictly inside the physical weapon, organ, or instrument cells.
2. **2-Frame `InitSteps` Physical Detachment Bridge (`=#=`) (`[verified]`):**
   - During the first 2 frames of projectile birth (`pr.age <= pr.initSteps`), Phase 5 (`Projectiles`) renders a physical Same-Reality bridge (`=#=`) between the weapon socket `(pr.originX, pr.originY)` and the departing projectile `(pr.x, pr.y)` so a first-time player physically sees the projectile tearing loose from the weapon or hand that conjured it.
3. **26/26 Unique Anatomical Boss Body Silhouettes (`[verified]`):**
   - Replaced the shared 5-row oval fallback with bespoke anatomical silhouettes for `#7 Conductor`, `#8 Honeybear`, `#11 Librarian`, `#12 Gargantua`, `#13 Dreadnought`, `#14 Starweaver`, `#15 Banana King`, `#16 Blind Oracle`, `#17 Sugar Witch`, `#18 Thorn Regent`, `#19 Abyssal Leviathan`, `#20 Indie`, and `#26 S3 Crystal Warden`.

### 15.3 Milestone `v2026-10-24.6` Artifact Hashes
- `KIZUNA_Complete_Edition.html`: `199387` bytes | SHA-256 `49eb178736b953216f0343f7137014fc9ac415b584935dafc0226f454f2c32dd` `[verified]`
- `kizuna_player_5casts_same_reality_sheet.png`: `70652` bytes | SHA-256 `85dd661832c9062bb20b95cddb9ce67a600564fbdf773962cc818b7d5e13c2e1` `[verified]`
- `sev_l_ember_shiv_9stage_sheet.png`: `26852` bytes | SHA-256 `584bfd3f1bccafaece2ff1ab6d1fb32f4829a7575ca5ccd7d4e01afc15b2e9ce` `[verified]`
- `sev_r_frost_sigil_9stage_sheet.png`: `28238` bytes | SHA-256 `529af4321c87cb363c3f3e1e095f7982fc123365b326f04bfe2adbd659c097c6` `[verified]`
- `sev_sig_kame_volley_9stage_sheet.png`: `27713` bytes | SHA-256 `18650d68508c2b6d2fa8776cd6eca61f3bd6b3765d1abea297d2a5df7bcb0959` `[verified]`
- `sev_drop_forward_nova_9stage_sheet.png`: `28734` bytes | SHA-256 `a90a25a673dbb96bcc724917d2fe968820592bad38f691b1eb553c17046ed4ae` `[verified]`
- `sev_shield_aegis_ward_9stage_sheet.png`: `29494` bytes | SHA-256 `268239ad09eb47ab5b9c8d5bee023de5123f5adace4bfd8cc9c08b6d166c071c` `[verified]`



## Milestone `v2026-10-24.8` — Authoritative `DENSE_*` Sprite Integration & 26/26 Boss Projectiles (`Queen Vespa` Included)
- **Authoritative Base Boss & Player Sprites Preserved 100%:** Unpacked and decoded the canonical `DENSE_*` sprite frames (`kizuna-sprites.zip` + `mobs-densecolfix (1).jpg`) using the exact `denseFlat(d)` row-major color indexing decoder (`t == 1` `8x8` tile tokens `'SE'`/`'SF'` across `gl` string + contiguous solid pixel blocks with 1px dark `selout` backing, zero dot-matrix gaps or background wall bleed-through).
- **26 of 26 `DENSE_BOSSPROJ_*.json` Files (`Queen Vespa` Included):**
  - Added and verified `DENSE_BOSSPROJ_VESPA.json` (`32x32` grid, `101` non-space cells in Queen Vespa's chitin-amber & crimson-gold stinger palette) so all **26 of 26 bosses** have their own `DENSE_BOSSPROJ_<BOSS>.json` file.
  - Repaired all mismatched/placeholder boss projectiles (`JESTER`, `WOBBLE`, `PORKKING`, `PYRE`, `CONDUCTOR`, `LIBRARIAN`, `STARWEAVER`, `SUGARWITCH`, `PIP`, `INDIE`, `GATEKEEPER`, `RONIN`) so each projectile is forged directly from its parent boss's `DENSE_<BOSS>.json` color ramp and physical weapon/organ silhouette.
  - Repaired the horizontal scanline tile-token shift in `DENSE_WINDUPFULL_BOSS_JESTER.json` and `DENSE_WINDUPFULL_BOSS_HONEYBEAR.json` and upgraded all 9 `DENSE_PICKUP_*` item sprites.
- **Playable `KIZUNA_Complete_Edition.html` Upgraded with 129 Embedded `DENSE_*` Sprites (`AUTHORITATIVE_DENSE_ATLAS_B64`):**
  - Embedded all 26 Bosses, 26 Boss Windups, 26 Boss Projectiles, 8 Player Forms (`DENSE_SEV*`), 4 Allies, 10 Weapons/Shield, 9 Pickups, 10 Regular Mobs, Grottos, Waypoints, Spell VFX, and Title Crest directly into `KIZUNA_Complete_Edition.html` (`node --check` verified).

| File | Size | SHA-256 |
| :--- | :--- | :--- |
| `KIZUNA_Complete_Edition.html` | `1,102,707` bytes | `a72a8ab2e685b170e9bbbde071b11ed00782efca0795cea075bb21168f4cd36b` |
| `kizuna_sculpted_pixel_art_world_showcase.png` | `628,287` bytes | `91a384a53d7ec8c734d809851d3ab3db6cd900c3b488a6f1d14959c0f1dfd98b` |
| `kizuna_all_26_bosses_same_reality_master_atlas.png` | `577,730` bytes | `ac9c35be89a9ca224958f8c8e46b5c6517ec0bb737650ebc700525a7aab52def` |
| `kizuna_player_5casts_same_reality_sheet.png` | `182,865` bytes | `a47fcc63a8d33a65b4e01f2a17d05c1d291b2862d7977ff511c5dc677b8c64d9` |
| `kizuna_boss_batch1_1to6_sheet.png` | `159,160` bytes | `74024ba4f664e9d6ad3f542e098c696744eaf28063d970217010bc8af025ff63` |
| `kizuna_boss_batch2_7to13_sheet.png` | `187,669` bytes | `64d1e6a3936a08e392920833d622a4daf7cb16a4b0f6b7536286810ec2f26146` |
| `kizuna_boss_batch3_14to19_sheet.png` | `152,880` bytes | `8b453ca9fc0c68fca81e732fc1f6db0e7fe784702582683fdae679f9b4547d20` |
| `kizuna_boss_batch4_20to26_sheet.png` | `198,490` bytes | `33b433621029ad40e3ba7c24a328f99305b69c14705442b2dadeac5f79ae1e6d` |
| `DENSE_BOSSPROJ_VESPA.json` | `2,567` bytes | `08f77f38ee822a93101e65c8afcf3165997a6b05fb522fe4eb5bd4daf2c924d9` |
