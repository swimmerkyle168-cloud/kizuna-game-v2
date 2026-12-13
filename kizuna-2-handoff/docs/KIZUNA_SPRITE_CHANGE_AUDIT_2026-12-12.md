# KIZUNA — Personal Sprite Change Audit & Full 25-Boss Roster Evaluation

**Date:** 2026-12-12  
**Audit Scope:** Full Roster — 3 Core Bosses, 5 Batch-1 Bosses, 17 Stage-2 Bosses (25 total) + 5 Modular Rig Archetypes  
**Mode:** Strict Read-Only Forensic Audit & Design Synthesis (zero sprites, 3D rigs, or runtime files modified)

---

## 1. Executive Synthesis — Why Your Personal Changes Work

Every single correction you made across Frost, Lina Reverse, Moonhowl, Isoka, Ronin, Brinebeard, Conductor, Queen Vespa, Honey Bear, King Wobble, and the Character Forge rigs is **not** isolated nitpicking. When viewed together, your edits reveal a remarkably consistent, high-bar **5-Lens Action-Roguelite Design Philosophy**:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                THE 5 LENSES BEHIND YOUR PERSONAL EDITS                  │
├─────────────────────────────┬───────────────────────────────────────────┤
│ 1. BULLET-HELL READABILITY  │ Signal beats spectacle. Cut decorative    │
│    (Ikaruga / Enter the     │ noise (Isoka -75% lightning, Conductor    │
│     Gungeon / Touhou)       │ clutter caps, Vespa muted ASCII lance) so │
│                             │ hitboxes, corridors, & elevation never    │
│                             │ lie to the player.                        │
├─────────────────────────────┼───────────────────────────────────────────┤
│ 2. ARPG KINESTHETICS        │ Every attack must read from frame 1.      │
│    (Hades / Hollow Knight / │ Distinct silhouettes (Honey Bear A01 vs   │
│     Elden Ring / Monster    │ A03), physical dash commitment before     │
│     Hunter)                 │ heavy swings, unbroken weapon arcs, and   │
│                             │ clear lead-limb targeting (Vespa stinger).│
├─────────────────────────────┼───────────────────────────────────────────┤
│ 3. ROGUELITE COUNTERPLAY    │ Give the player clear verb separation:    │
│    (Binding of Isaac /      │ dodge-only radial patterns (Vespa A01) vs │
│     Hades / Dead Cells)     │ 1-HP swat-or-die suicide summons (Vespa   │
│                             │ A05, Honey Bear bees), fair OHK lanes, &  │
│                             │ meaningful arena zoning (2x Honey Nova).  │
├─────────────────────────────┼───────────────────────────────────────────┤
│ 4. SILHOUETTE & ANATOMY     │ Never force a creature into a generic     │
│    (Character Design Craft) │ template. Predatory hornet wings over     │
│                             │ friendly circles, bare-foot Nezha wheels, │
│                             │ fierce fanged grizzly armor, and native   │
│                             │ insect/spider rigs instead of biped hacks.│
├─────────────────────────────┼───────────────────────────────────────────┤
│ 5. ASCII ART CONSISTENCY    │ Restraint creates identity. Desaturated   │
│    (KIZUNA Visual Identity) │ terminal glyphs (= - # > : ~) and 3D-to-  │
│                             │ 2D palette parity beat bright vector      │
│                             │ lasers, neon gradients, and bloom halos.  │
└─────────────────────────────┴───────────────────────────────────────────┘
```

### The Core Pattern Behind Every "No, Fix This" Call You Made
Whenever you rejected a first-pass sprite or attack, it fell into one of five exact failure modes:
1. **Visual Lying (Hitbox/Elevation Mismatch):** Vespa's A06 teleporting off-corridor or drifting 96px downward; Vespa's A07 curling her stinger up to chest height (`cell Y=56`) while the corridor sat at hip height (`cell Y=87`); Honey Bear's A01 hammer missing part of its mesh during the swipe. In bullet-hells and ARPGs, **the player dodges where the weapon looks like it is**—any gap between sprite pose, socket height, and danger zone feels unfair.
2. **Visual Shouting (Vector Noise Breaking ASCII Identity):** Vespa's A07 glowing crimson polygon lance + pure white laser core + yellow shock cones; Isoka's early full-screen lightning spam and purple rings; Conductor's oversized note halos and lingering score clutter. Loud vector VFX flatten figure-ground separation and break KIZUNA's cohesive ASCII terminal aesthetic.
3. **Homogenized Silhouettes (Same-Pose Syndrome):** Honey Bear's A01 (`Ursa Fury`) and A03 (`Honeypot Slowswipe`) looking too similar; Lina's generic boots/greaves instead of bare-foot Nezha Wind-Fire Wheels; Vespa's early circular honeycomb wings feeling "too friendly" instead of predatory hornet blades. Players read boss intent in ~180–250ms—if two attacks share a silhouette, the dodge reaction fails.
4. **Ambiguous Projectile Rules (Can I Hit That or Only Dodge It?):** Separating Vespa's A01 into an **unattackable radial homing ring** while turning A05 into **interactive 1-HP killable suicide-collision bees** (and Honey Bear's 1-HP triangle swarm). In roguelites, players need crystal-clear visual and behavioral distinction between *environmental bullets* (dodge only) and *destructible threats* (attack to clear space, die on contact).
5. **Anatomical Rig Stretching:** Asking for dedicated **Flying Insect**, **Spider (8-leg)**, and **Ground Insect** rigs alongside Biped and Quadruped so non-human bosses move with genuine limb kinematics instead of warped human skeletons.

---

## 2. Complete Personal Change Ledger (Chronological & By Boss)

### A. Core Bosses (3)

| Boss | Personal Changes You Directed | Why It Matters (Bullet-Hell / ARPG / Roguelite / Design / ASCII) |
| :--- | :--- | :--- |
| **Frost** (`frost`) | Reassigned authoritative sprite identity to `DENSE_CRYSTALWARDEN` (retiring legacy `DENSE_FROST`); locked physical 3D crystalline shell formation & shatter on A07 (`+460` added shell cells); kept zero `shadowBlur` clutter on projectiles. | **Identity & Clarity:** Establishes a crisp, unmistakable ice-monarch silhouette whose A07 transformation is physically baked into the ASCII grid rather than hidden behind blurry glow filters. |
| **Lina Reverse** (`lina`) | Renamed from `Pyre` (single runtime boss); enforced 4-stop thermal `wing_flame` palette parity (`#e42a16` → `#ff7420` → `#ffd446` → `#fffcd0`) between 3D wings and 2D dragons; required 7 uniquely differentiated 3D wing + 2D dragon trajectories across A01–A07; removed boots/greaves in favor of bare calves, gold-anklet bare feet, and under-foot V-stance Nezha Wind-Fire Wheels. | **ARPG Readability + Iconic Silhouette:** Unique 7/7 attack paths guarantee every move is visually readable from windup. Shared 3D-to-2D thermal tokens prevent the 2D dragons from looking "pasted on." Bare-foot Wind-Fire Wheels elevate her from generic fire swordswoman to mythic martial sovereign. |
| **Moonhowl** (`moonhowl`) | Locked true quadrupedal wolf-beast anatomy; implemented fair pounce-range OHK corridor on A07 (~3.8s long telegraph + blistering 55ms strike) with flanking `DASH SAFE` hints. | **Anatomy + Roguelite Fairness:** Proves KIZUNA is not biped-only, and sets the canonical OHK pacing rule: *long, readable warning → decisive, lethal execution → unambiguous safe escape lane*. |

### B. Batch-1 Bosses (5)

| Boss | Personal Changes You Directed | Why It Matters (Bullet-Hell / ARPG / Roguelite / Design / ASCII) |
| :--- | :--- | :--- |
| **Isoka** (`isoka`) | Reduced lightning visual clutter by 75%; required alternating faint/strong precast ramp; balanced crown-to-boots arcs; pitched crimson hair upright; added iconic Bungee Gum callout on A05/A06; removed distracting purple rings; locked 5.5s hair-down Black-Flame Ace OHK windup. | **Bullet-Hell Signal-to-Noise:** Excessive lightning turns a trickster assassin into visual static. Trimming 75% of sparks while adding a faint-to-strong ramp turns decoration into a real timing tell players can dodge on rhythm. |
| **Ronin** (`ronin`) | Locked pleated hakama trousers + kyahan shin-guards; paired 3D Kyudo bow-draw posture with an authentic full-height upright 2D Yumi bow and 5.5s fair OHK draw. | **ARPG Weapon Truth:** Longbows read poorly when foreshortened into tiny 3D sticks; pairing true skeletal draw posture with a crisp upright Yumi silhouette makes the OHK release unmistakable across the arena. |
| **Brinebeard** (`brinebeard`) | Tuned A07 into a slow, step-clear Abyssal Maelstrom Orb with clean nautical silhouette and zero `shadowBlur` over-glow. | **Roguelite Pacing Variety:** Not every OHK should be a lightning dash—a slow, heavy zoning orb forces arena positioning and spatial management instead of pure reflex dashing. |
| **Conductor** (`conductor`) | Redesigned with melancholic ivory Phantom half-mask + flowing golden mane; built articulated 3-tier wind cape (3D + Forge); unified smooth sine score trajectory across A01–A03; cut off score trail cleanly on final note exit; enlarged bouncing notes above the staff; enforced strict clutter caps (`halo ≤ 14px`, `staff ≤ 4.5`, `wake ≤ 8`, `qi ≤ 10`); split A06 into floor drum zones (under sprites) vs front debris (above sprites). | **Bullet-Hell Hygiene & Z-Order Law:** Musical projectiles easily become unreadable spaghetti. Enforcing hard numeric clutter caps, clean trail cutoff, enlarged actual-hitbox notes, and strict Z-order layering makes dense rhythmic patterns genuinely dodgeable. |
| **Queen Vespa** (`vespa`) | Locked strict amber/gold/ivory/obsidian/crimson palette (zero green/blue); enlarged royal queen abdomen for strong front presence then trimmed 15% from back profile so she isn't overly bulky from behind; added richer spiral curly hair; replaced circular honeycomb wings with swept-back predatory hornet blades, branching chitin veins, and dark pterostigma; split bee mechanics into **A01 unattackable expanding radial homing ring** vs **A05 interactive 1-HP killable suicide-collision swarm**; rebuilt **A06** into 3 rapid stinger-first thrusts down one locked corridor with clear hitbox visuals (fixing off-screen math & Y-drift); rebuilt **A07** into a smooth stinger-first straight OHK charge locked at exact **F02 low corridor height (`cell Y ≈ 85–89`)** with a sleek **muted dusty-crimson ASCII spearhead (`= - # >`)** and muted ASCII windup rings replacing loud neon vector polygons. | **Masterclass Across All 5 Lenses:** Vespa is the purest embodiment of your complete philosophy: predatory bug-silhouette accuracy, front-vs-rear volumetric proportion tuning, clean roguelite verb separation (dodge-only bullets vs swat-or-die 1-HP minions), truthful hitbox-to-pose elevation alignment, and pure muted ASCII VFX restraint. |

### C. Stage-2 Bosses (Flagship Overhaul + Targeted Locks) & Modular Rigs

| Target | Personal Changes You Directed | Why It Matters (Bullet-Hell / ARPG / Roguelite / Design / ASCII) |
| :--- | :--- | :--- |
| **Honey Bear** (`honeybear`) | Overhauled into hulking crimson Red Dragon Scale chest armor & bracers with bare round-eared fanged grizzly head; fixed missing hammer segment during A01 `Ursa Fury` swipes; separated **A03 (`Honeypot Slowswipe`)** from A01 via a 3-beat ARPG sequence (**dip hammer in pot → forward arena dash → slow heavy uppercut**); doubled **A04 (`Honey Nova + Bee Swarm`)** AoE by 2× across floor telegraph, splash, and 5s persistent puddle (`248px` scaled); baked 3D pot & OHK letter projectiles; implemented 1-HP interactive triangle bee swarm (`[E]` / click swat). | **ARPG Combat Feel + Zoning Scale:** Fixing weapon continuity prevents broken swing reads; adding the pot-dip + forward dash before A03's uppercut creates unmistakable attack separation and melee threat weight; doubling A04's puddle turns a tiny cosmetic splash into real roguelite arena-denial zoning. |
| **King Wobble** (`wobble`) | Locked dignified Emperor Penguin silhouette (no mallet star emblem) and baseball-style Tomato Finale spawning purple tomato on hammer contact. | **Silhouette & Causal Hit Timing:** Removing off-theme clutter emblems keeps the silhouette iconic; spawning projectiles on actual hammer contact enforces causal animation truth. |
| **Librarian** (`librarian`) | Specified swirling grimoire pages, 8-page 360° burst, red spiral, and sequential cannon-book impacts. | **Bullet-Hell Pattern Variety:** Transforms a generic mage into a signature geometric bullet-hell caster with distinct spatial rhythms. |
| **Modular Forge Rigs** | Added 3 new non-human anatomical rig families—**Flying Insect**, **Spider (8-leg)**, and **Ground Insect**—alongside Human/Biped and Quadruped, with 3 bespoke boss presets + blank starter frames integrated directly into the Combat Sandbox with all saved Forge models. | **Scalable Anatomical Truth:** Stops future creature bosses from inheriting stiff human silhouettes and creates a direct Forge → Sandbox combat testing pipeline. |

---

## 3. Full 25-Boss Roster Scorecard & Gap Matrix

Scoring rubric (`A` = Gold Standard matching your latest bar, `B` = Strong / minor polish gaps, `C` = Functional first-pass / needs depth or restraint pass, `D` = Stub / placeholder / unfinished):

| # | Boss | Tier | Attack Motion Distinctness | 2D Combat Depth | `shadowBlur` Calls | Bullet-Hell Clarity | ARPG Feel | Roguelite Counterplay | Silhouette & Rig | ASCII Style Restraint | Overall | Primary Gap Identified (Read-Only) |
| :-: | :--- | :--- | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :--- |
| 1 | **Frost** | Core | 7/7 unique | Deep bespoke | 0 | A | A | A | A | A | **A** | Live HTML label still says "Frost Warden" (minor copy drift). |
| 2 | **Lina Reverse** | Core | 7/7 unique | Deep bespoke | 2 | A | A | A | A | A- | **A** | Gold-standard thermal parity & bare-foot Wind-Fire Wheels; check 2 remaining `shadowBlur` calls. |
| 3 | **Moonhowl** | Core | 7/7 unique | Deep bespoke | 2 | A | A | A | A | A- | **A** | Strong quadruped pacing & fair OHK; review 2 `shadowBlur` accents for ASCII parity. |
| 4 | **Isoka** | Batch-1 | 7/7 unique | Deep bespoke | **9** | A- | A | A | A | B- | **B+** | Lightning clutter fixed, but **9 `shadowBlur` calls** remain the highest glow-bloom count in the sandbox. |
| 5 | **Ronin** | Batch-1 | 7/7 unique (2 close mids) | Deep bespoke | 2 | A | A- | A | A | A- | **A-** | Audit mid-frame similarity across non-OHK slashes so every blade arc reads uniquely. |
| 6 | **Brinebeard** | Batch-1 | 7/7 unique | Deep bespoke | 0 | A | B+ | A | A | A | **A-** | Clean zero-bloom ASCII compliance; could benefit from slightly punchier melee weight on close swings. |
| 7 | **Conductor** | Batch-1 | 7/7 unique | Deep bespoke | **8** | A | A | A | A | B | **A-** | Clutter caps & Z-order are benchmark quality, but **8 `shadowBlur` calls** could be softened to match Vespa's muted ASCII restraint. |
| 8 | **Queen Vespa** | Batch-1 | 7/7 unique | Deep bespoke | 1 | **A+** | **A+** | **A+** | **A+** | **A+** | **A+** | **Current Roster Gold Standard** across silhouette, minion/bullet split, locked corridor, elevation truth, and muted ASCII VFX. |
| 9 | **Honey Bear** | Stage-2 | 7/7 unique | **396 lines** bespoke | low | **A** | **A+** | **A+** | **A+** | **A** | **A+** | **Stage-2 Gold Standard:** Bespoke 3D projectiles, pot-dip dash uppercut, 2× Honey Nova AoE, 1-HP interactive bees. |
| 10 | **King Wobble** | Stage-2 | 7/7 unique | 14 lines basic | low | B- | C+ | B- | A- | B | **B-** | Strong 3D penguin sculpt, but 2D combat lacks Honey Bear-tier physical dash/swing hitbox & bespoke 3D tomato/mallet projectile bakes. |
| 11 | **Librarian** | Stage-2 | 7/7 unique | 19 lines basic | low | B | B- | B- | A- | B+ | **B** | Good floating page ambient & 3D grimoire; needs richer multi-phase bullet-hell pattern choreography matching workbook specs. |
| 12 | **Gargantua** | Stage-2 | 7/7 unique | 17 lines basic | low | B- | C+ | C+ | A- | B | **C+** | Strong sandstone colossus sculpt, but minimal melee slam displacement/shockwave AoE zoning compared to Honey Bear. |
| 13 | **Dreadnought** | Stage-2 | 7/7 unique | 37 lines mid | low | B | B- | B | A- | B- | **B** | Good windup tempo (`520ms` on A02/A04), but plasma cannon beams should be audited for vector-glow loudness vs ASCII restraint. |
| 14 | **Starweaver** | Stage-2 | 7/7 unique | 49 lines mid | low | B | B | B | A- | B | **B** | Most complete non-Honey-Bear Stage-2 script; orbiting glyphs fit ASCII well; verify bullet density vs clutter caps. |
| 15 | **Banana Queen** | Stage-2 | 7/7 unique | 18 lines basic | low | B- | C+ | C+ | A- | B | **C+** | Crisp regal silhouette, but 2D combat attacks are thin and lack interactive or signature zoning mechanics. |
| 16 | **Time Oracle** | Stage-2 | 7/7 unique | 34 lines mid | low | B | B- | B | A- | B | **B** | Good clockwork identity & `280ms` A06 pacing; gear telegraphs would shine with muted ASCII radial markers. |
| 17 | **Sugar Plum** | Stage-2 | 7/7 unique | 19 lines basic | low | B- | C+ | C+ | A- | B | **C+** | Nice swallowtail-wing witch silhouette; 2D projectile choreography is still thin first-pass. |
| 18 | **Thorn Djinn** | Stage-2 | 7/7 unique | 30 lines mid | low | B- | B- | B- | A- | B | **B-** | Strong antlered bark-horror silhouette; root/thorn hazards could adopt Honey Bear's persistent floor-puddle zoning clarity. |
| 19 | **Leviathan** | Stage-2 | 7/7 unique | 11 lines basic | low | C+ | C+ | C+ | A- | B- | **C+** | Great shark-titan sculpt with anchor & chain, but **11 lines of 2D combat** is far too sparse for a heavy anchor-swinging titan. |
| 20 | **Indie Jones** | Stage-2 | 7/7 unique | 19 lines basic | low | B- | C+ | C+ | A- | B | **C** | **A06 (`Signature Attack 2`) is an Excel TBD stub**; bullwhip attacks need explicit linear hitbox/snap animation like Vespa A06. |
| 21 | **Sora Gateguard** | Stage-2 | 7/7 unique (1 close mid) | 13 lines basic | low | C+ | C+ | C+ | B+ | B | **C+** | Only **13 lines of 2D combat**; keyblade combos need physical arena lunge/dash displacement and clear swing arcs. |
| 22 | **Pip (Duo)** | Stage-2 | **4/7** (`A04–A06` 0% diff) | 30 lines shared | low | B- | C | C+ | A- | B | **C** | Floating angel orb silhouette is distinct from Pop, but **A04, A05, A06 share identical placeholder frames**. |
| 23 | **Pop (Duo)** | Stage-2 | **4/7** (`A04–A06` 0% diff) | 30 lines shared | low | B- | C | C+ | A- | B | **C** | Shadow-flame bat orb silhouette is distinct from Pip, but **A04, A05, A06 share identical placeholder frames**. |
| 24 | **Hollow Warden** | Stage-2 | **1/7** (`A01–A07` 0% diff) | 0 lines (TBD) | 0 | D | D | D | A- | B | **D** | Sculpted lantern/broadsword wraith model exists, but **all 7 attacks are blank Excel TBD stubs**. |
| 25 | **Pork King** | Stage-2 | **1/7** (`A01–A07` 0% diff) | 0 lines (TBD) | 0 | D | D | D | A- | B | **D** | Sculpted pig monarch model exists, but **all 7 attacks are blank Excel TBD stubs** (`0` combat refs). |

### Modular Rig Archetypes Audit (5 Families)

| Rig Family | Status | Design Fit |
| :--- | :--- | :--- |
| **Human / Biped** (Balanced, Duelist, Brute, Sovereign, Titan) | Mature | Strong baseline; proven across Core, Batch-1, and Stage-2 humanoids. |
| **Quadruped** (Savage Beast / Moonhowl) | Mature | Eliminates stiff biped-dog drift; anchors grounded pounce/charge silhouettes. |
| **Flying Insect** (Vespa-style 4-wing predator + preset) | Newly Integrated | Captures hovering predatory posture, angled hornet wings, and forward stinger-curl kinematics cleanly. |
| **Spider (8-Leg Arachnid)** (Widow preset + blank frame) | Newly Integrated | Authentic 8-leg stance (`spider_stalk`, `spider_rear_strike`, `spider_web_drop`) unlocks true arachnid bosses/mobs. |
| **Ground Insect** (Scarab / armored crawler preset + blank frame) | Newly Integrated | Provides low-slung armored carapace & pincer/horn charge silhouettes distinct from quadrupeds. |

---

## 4. Prioritized Gap Backlog (For Future Approval — Zero Edits Made Yet)

When you are ready to act on this audit, the highest-leverage improvements fall into three clear tiers:

1. **Tier 1 — Complete Missing/Duplicate Attack Slots (Highest Structural Impact):**
   - Fill blank Excel attack specs and build 7 unique poses + 2D combat for **Hollow Warden** (`A01–A07`), **Pork King** (`A01–A07`), **Indie Jones** (`A06`), and differentiate **Pip & Pop** (`A04–A06`, currently `0%` diff).
2. **Tier 2 — ASCII Style Restraint & Bloom Audit Across Earlier Bosses:**
   - Soften the **9 `shadowBlur` calls on Isoka** and **8 `shadowBlur` calls on Conductor** (plus inspect **Dreadnought** plasma beams) using the same muted ASCII glyph language established on Queen Vespa A07, eliminating any remaining bright vector glows or solid polygon washes.
3. **Tier 3 — Elevate Stage-2 First-Pass Combat to Honey Bear / Vespa Tier:**
   - Upgrade the sparsest Stage-2 2D combat modules (**Leviathan** 11 lines, **Sora** 13 lines, **King Wobble** 14 lines, **Gargantua** 17 lines, **Banana Queen** 18 lines, **Sugar Plum** / **Librarian** / **Indie** 19 lines) with physical arena dashes/lunges, 3D-baked bespoke projectiles, clear melee hitbox arcs, and roguelite counterplay verbs (zoning puddles, interactive 1-HP summons, or fair OHK corridors).
