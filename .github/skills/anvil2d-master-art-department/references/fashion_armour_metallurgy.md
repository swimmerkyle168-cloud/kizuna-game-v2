# Fashion, Armour, Weaponry, Metallurgy & Material World History

> **Core Design Mandate:** Great fantasy and sci-fi objects look believable because they obey **physical construction, functional joinery, material economics, aging, and real motion**. Never decorate blank silhouettes with arbitrary spikes or floating plates—design how every garment is tailored, how every plate articulates, how every tang seats into its hilt, and how time marks its surface.

---

## 1. Global Fashion History, Haute Couture, Tailoring & Draping
- **Structural Tailoring vs. Bias Draping:**
  - **Tailored Garments** (European doublet/coat, Chinese *changshan*/*feiyufu*, Japanese *haori*): Built from structured panels, gussets, darts, and interlinings that hold crisp architectural silhouettes around the shoulders and chest while leaving gusseted underarm freedom for sword movement.
  - **Draped Garments** (South Asian *sari*/*dhoti*, Greco-Roman *chiton*/*chlamys*, Andean *unku* & mantle, haute couture Madame Grès / Madeleine Vionnet bias-cut gowns): Gravity and fabric weight create cascading radial folds emanating strictly from **tension anchor points** (shoulder clasps, waist sashes, pinned brooches).
- **Textile Construction & Weave Behavior:**
  - **Heavy Wool / Felted Mantle:** Thick blunt folds, slow weighty sway, matte fuzzy light absorption (ideal for weathered travel cloaks).
  - **Raw Silk / Habotai / Gauze:** Sharp crisp micro-ripples, translucent edge catch, high-frequency flutter in wind (ideal for wuxia/xianxia sashes and Happi's scarf tail).
  - **Quilted Gambeson / Padded Linen:** Structured diamond or vertical stitch channels preventing billowing, worn *under* plate/mail to absorb blunt shock.
  - **Brocade & Embroidered Hem Trim:** Heavy metallic/silk thread borders add physical weight at garment hems, creating distinctive bottom-weighted pendulum swing during turns.
- **KIZUNA Application:** Every hero, NPC, and boss garment must identify its **anchor clasps**, **fabric weight class**, and **hem weighting** so secondary cloth motion (`stepSecondarySpring`) drapes realistically instead of flapping like paper.

## 2. Historical Armour & Articulation Engineering
- **True Articulation Joints (How Armour Moves Without Clipping):**
  - **Lames & Sliding Rivets:** Gothic *Sallet* tails, Milanese *pauldrons*, articulated *faulds* and *tassets* overlap like lobster shells using slotted brass/steel rivets and internal leather straps (*leathers*) so joints expand on the outside of a bend and telescope inward on the inside.
  - **Lamellar & Scale (*Ō-yoroi*, *Dō-maru*, Byzantine *Klivanion*, Ming *Mountain-Pattern* Armour):** Hundreds of small lacquered iron or rawhide plates laced with silk cord (*odoshi*) drape over the torso with audible flexible rhythm—providing rich layered silhouette stepping ideal for micro-ASCII texture banks.
  - **Mail (*Hauberk*) & Brigandine:** Riveted steel rings protect flexible joints (armpits, inner elbows, groin) where rigid plate cannot cover; brigandine conceals riveted steel plates inside rich velvet or wool doublets studded with brass heads.
- **Silhouette & Aging:** Armour is never mirror-smooth chrome everywhere—combat mars edges, leather straps darken with sweat/oil, rain patinates recessed grooves, while raised flutes stay bright from cloth polishing.

## 3. Weapon Design & Functional Metallurgy
- **How Real Weapons Connect (Zero Floating Blades):**
  - **Tang & Hilt Assembly:** A sword blade narrows into a hidden tang seated through a guard (*crossguard* / *tsuba*), clamped by a collar (*habaki* / *ferrule*), wrapped grip (*tsuka-ito* over rayskin *samegawa*, or cord-bound leather over wood), and locked with a counterweight pommel or bamboo *mekugi* pin.
  - **Polearms & Axes:** Socketed or langet-strapped iron straps rivet down the ash/hickory haft to prevent the head shearing off on impact; a heavy steel *butt-cap* balances reach.
  - **Weight & Taper:** Real blades feature **distal taper** (thick sturdy spine near the guard tapering razor-thin toward the tip) and **fullers** (grooves that lighten weight while preserving stiffness)—giving authentic geometric light-catching ridges.
- **Metallurgy & Surface Physics:**
  - **Crucible Wootz / Pattern-Welded Damascus Steel:** Swirling light/dark iron-carbide bands etched subtly across the blade face (`MASTER_MATERIAL_SWATCHES.wootz_steel`).
  - **Differential Clay Quenching (*Hamon*):** Clay-insulated spines stay tough pearlite while exposed edges quench into glass-hard martensite, leaving a wavy frosty crystalline *hamon* line (`seppukublade`).
  - **Patination & Alloys:** Japanese *shakudo* (deep blue-black violet-patinated copper-gold), *shibuichi* (silvery olive copper-silver), verdigris weathered bronze (`briar_abyss`), hammered blued steel, and fire-scale blackened wrought iron (`sunken_foundry`).

## 4. Jewellery, Watchmaking, Ceramics & Woodworking
- **Fine Jewellery & Lapidary:** Bezel-set vs. prong-set cabochon/faceted stones; filigree wirework, granulation beads, cloisonné enamel cells separated by thin gold/copper cloisons. **KIZUNA Application:** Every Unique Ring, Amulet, and Boss Relic in `item_art_engine.mjs` must show **physical stone settings** (prongs/bezels + rim catchlight) rather than flat pasted circles.
- **Horology & Watchmaking (Mystical Sci-Fi Bridge):** Exposed brass gear trains, blued-steel screws, Geneva stripes (*Côtes de Genève*), sapphire pivot jewels, and concentric astrolabe/armillary vernier rings. Directly grounds KIZUNA's **mystical sci-fi Citadel** (`astral_sanctum`, ancient time-mechanisms) in tangible clockmaker craftsmanship instead of generic neon sci-fi tubes.
- **Ceramics & Glaze Chemistry:** Wheel-thrown horizontal ribbing, crackle celadon glaze pooling darker in recessed carvings, matte stoneware bases contrasting glossy glazed shoulders, and *kintsugi* gold-lacquer fracture seams.
- **Woodworking & Joinery:** Mortise-and-tenon beams, dovetail chests, Japanese *kigumi* interlocking trusses, bentwood shields, and visible end-grain vs. long-grain weathering (silver-grey sun-bleached outdoor cedar vs. rich oiled interior walnut).

## 5. Historical Architecture, World Civilizations, Sci-Fi & Industrial Design
- **Structural Honesty Across Civilizations:**
  - **Post-and-Lintel & Bracketed Timber** (Tang-Song *dougong*, Greek temple): Wide overhanging eaves cast deep cool shadow bands protecting colourful painted brackets underneath.
  - **True Arch, Groin Vault & Flying Buttress** (Roman, Gothic, Timurid *iwan*): Radial wedge voussoirs + keystone visibly carry roof loads downward into thickened stepped piers.
  - **Polygonal Dry-Stone & Monolithic Carving** (Inca *Coricancha*, Great Zimbabwe, Lalibela): Interlocking beveled stone blocks, battered tapered walls wider at the base than the crown.
- **Industrial Design & Mystical Sci-Fi (Dieter Rams / Syd Mead / Ancient Relics):**
  - Every mechanical element displays **functional affordance**: recessed grips, heat-vent louvers, bolted inspection hatches, load-bearing chamfers, cable/conduit routing tracks, and wear paths where hands or sliding parts rub repeatedly.
  - **KIZUNA Mystical Sci-Fi Law:** Ancient Citadel technology looks like **forged bronze, carved obsidian, horological brass astrolabes, and crystal waveguides**—never sleek plastic Apple-white corridors or generic cyberpunk magenta grids.

## 6. How Objects Age & Tell Story (Weathering Hierarchy)
1. **Gravity & Water:** Rain streaks vertically down stone sills; moss and damp darkening accumulate strictly at base plinths and north-facing crevices.
2. **Human Touch:** Sword hilts, shield handles, stair treads, and door knockers polish smooth and dark where hands/feet contact repeatedly, while recessed corners collect dust/verdigris.
3. **Heat & Combustion:** Soot blackens the upper lip of braziers and furnace arches (`amber_catacombs`, `sunken_foundry`); bronze shifts through straw-gold → violet → ash-scale under repeated flame.
4. **Structural Repair:** Iron staple cramps bridging cracked stonework, wrapped linen patches on battle shields, and gold-lacquer seams make KIZUNA's world feel centuries old and lived-in.
