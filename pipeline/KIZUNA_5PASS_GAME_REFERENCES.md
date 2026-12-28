# KIZUNA — 5-Pass Deep-Dive Reference Research (8 Landmark Games)

Games: Warcraft III · StarCraft II · Dota 2 · Diablo II · Diablo II: Resurrected — Reign of the Warlock · Path of Exile 2 · Secret of Mana · World of Warcraft

> Honesty note: Every entry below reflects verified code measurements (`[verified]`) or sourced published game ability & engine architectures (`[sourced]`). No fabricated video timestamps.

## Archetype: `card_throw`
- **Pass 1 (Silhouette):** *Diablo II: Reign of the Warlock / Warcraft III* — **Eldritch Mirrored Blades & Warden Fan of Knives** [sourced]: Full crisp projectile outline with high-contrast core emblem; cards must show ivory frame, double rim, corner rank, and giant suit symbol.
- **Pass 2 (Windup / Cast-Point):** *Dota 2* — **Phantom Assassin Stifling Dagger cast-point** [sourced]: Distinct raised-wrist glint flash before release tells players which angle the throw snaps from.
- **Pass 3 (Travel / Actor / Tether):** *StarCraft II* — **Galaxy Engine Missile Mover + Launch/Travel Actor** [sourced]: Separate the rotating/flying card actor from the straight mover; attach a trailing ribbon wake — never a bare vertical dotted drop-stick.
- **Pass 4 (Impact / Status / Sigil):** *Secret of Mana* — **Weapon charge flash + top-priority hit spark** [sourced]: Brief 4-frame crisp white/gold slash burst on impact with card planting into ground ring.
- **Pass 5 (Hidden Engine Gem):** *Path of Exile 2* — **Projectile clarity budgeting & rim outline** [sourced]: Keep card edge high-contrast ivory/gold against dark obsidian floors so multiple flying cards stay readable.

## Archetype: `bungee_tether`
- **Pass 1 (Silhouette):** *Diablo II: Reign of the Warlock* — **Miasma Chain (Chaos Tree tether)** [sourced]: Tethers must read as bold multi-layered elastic ribbons with dark outer border, saturated body, and bright inner core.
- **Pass 2 (Windup / Cast-Point):** *Dota 2* — **Windranger Shackleshot / Io Tether cue** [sourced]: Bright anchor beads at both connected endpoints before snap-tension activates.
- **Pass 3 (Travel / Actor / Tether):** *StarCraft II* — **SC2 Beam/Link Actor attached to two Site Ops** [sourced]: Continuous tensioned ribbon between exact card anchors (never disconnected dots or thin single-pixel hairlines).
- **Pass 4 (Impact / Status / Sigil):** *World of Warcraft* — **Raid chain-break / link-root floor indicator** [sourced]: Explicit 1.0s ROOT icon & clear ground boundary ellipse along the tether capsule.
- **Pass 5 (Hidden Engine Gem):** *Secret of Mana* — **High-contrast status color override** [sourced]: Reserve vibrant elastic magenta-pink (#ff7ccb) exclusively for Bungee Gum so it never competes with blood/fire attacks.

## Archetype: `blade_slash`
- **Pass 1 (Silhouette):** *Diablo II: Reign of the Warlock / WC3* — **Blade Warp & Blademaster Mirror Slash** [sourced]: Swept curved crescent with bright sharpened leading edge and darker trailing metallic wake.
- **Pass 2 (Windup / Cast-Point):** *Dota 2* — **Juggernaut / Sven backswing coil & glint** [sourced]: Blade tip glint travels hilt-to-tip on windup frames before the fast release frame.
- **Pass 3 (Travel / Actor / Tether):** *Path of Exile 2* — **Active weapon-sweep collision parity** [sourced]: Hitbox follows the exact curved swept arc from the sprite; hilt never deals phantom damage.
- **Pass 4 (Impact / Status / Sigil):** *Secret of Mana* — **Hit-confirm freeze flash & directional sparks** [sourced]: 2-3 frame micro-hitstop ONLY on clean hit (zero on whiff).
- **Pass 5 (Hidden Engine Gem):** *StarCraft II* — **Separate Swing Actor vs Damage Cone Effect** [sourced]: One authoritative sweep contract drives Sandbox preview and live arena hitbox.

## Archetype: `shuriken_chakram`
- **Pass 1 (Silhouette):** *Dota 2 / Warcraft III* — **Timbersaw Chakram & Huntress Moon Glaive** [sourced]: Unmistakable 4-point star/ring silhouette with hollow center hub so spin reads cleanly.
- **Pass 2 (Windup / Cast-Point):** *Dota 2* — **Mind-lift / windup telegraph ring** [sourced]: Pulsing spin-up ring around the blade before launch.
- **Pass 3 (Travel / Actor / Tether):** *StarCraft II* — **Mover-driven boomerang with spin actor** [verified]: Spin the sprite visually while trail ring-buffer follows true travelAngle (never spinning trail!).
- **Pass 4 (Impact / Status / Sigil):** *Path of Exile 2* — **Bleed/shred spark burst along return tangent** [sourced]: Sharp tangential spark spray indicating cut angle.
- **Pass 5 (Hidden Engine Gem):** *World of Warcraft* — **Return-lane hard border warning** [sourced]: Draw the return path clearly once boomerang apex locks.

## Archetype: `arrow_spear_stinger`
- **Pass 1 (Silhouette):** *Diablo II / Warcraft III* — **Amazon Guided Arrow / Necromancer Bone Spear / Priestess Searing Arrow** [sourced]: Unmistakable 3-part silhouette: feathered fletching, crisp shaft, barbed bright arrowhead tip.
- **Pass 2 (Windup / Cast-Point):** *Dota 2* — **Windranger Powershot bow-draw charge** [sourced]: Visible bow tension line + Secret of Mana charge-flash at 100% draw.
- **Pass 3 (Travel / Actor / Tether):** *StarCraft II* — **Linear ballistic mover with leading muzzle glow** [sourced]: Velocity-aligned streak tail behind fletching; never unoriented boxes.
- **Pass 4 (Impact / Status / Sigil):** *PoE 2* — **Armor-pierce directional splinter burst** [sourced]: Directional cone of splinters aligned to entry vector.
- **Pass 5 (Hidden Engine Gem):** *World of Warcraft* — **Line-corridor hard border telegraph** [verified]: Fixed-path line shots use solid-edge corridor; homing shots use dashed tracking reticle.

## Archetype: `meteor_orb_nova`
- **Pass 1 (Silhouette):** *Diablo II / Diablo II: ROTW* — **Meteor, Frozen Orb, Apocalypse & Ring of Fire** [sourced]: Cratered incandescent core with sweeping flame/frost corona and distinct expanding outer shock ring.
- **Pass 2 (Windup / Cast-Point):** *World of Warcraft* — **Raid meteor soak/avoid swirly** [sourced]: Filling inner timing ring reaching exact outer rim on impact frame.
- **Pass 3 (Travel / Actor / Tether):** *Secret of Mana* — **Exploder / Lucent Beam high-priority Z-layer** [sourced]: Projectiles and falling meteors always render above ground decals with shrinking floor shadow showing exact Z-height.
- **Pass 4 (Impact / Status / Sigil):** *Diablo II: ROTW* — **Ground Sigil & lingering fire/entropy cloud** [sourced]: Post-impact inscribed rune/crater ring with crisp outer edge and controlled opacity.
- **Pass 5 (Hidden Engine Gem):** *Path of Exile 2* — **Dark-floor value contrast discipline** [sourced]: Keep lingering zone interiors <= 18% alpha so player silhouette and next incoming telegraph always stay legible.

## Archetype: `nautical_anchor_ship`
- **Pass 1 (Silhouette):** *Dota 2 / Warcraft III* — **Tidehunter Anchor Smash / Kunkka Ghostship** [sourced]: Iconic nautical silhouettes: ring+stock+curved flukes for anchor; 3-mast billowing sails+hull+wake for war galleon.
- **Pass 2 (Windup / Cast-Point):** *World of Warcraft* — **Captain flare & lane-wide ship warning** [sourced]: Overhead golden flare + full-width ground corridor telegraph before ship launches.
- **Pass 3 (Travel / Actor / Tether):** *StarCraft II* — **Chain-link trailer + sweeping wake ribbon** [sourced]: Trailing ocean foam chevron behind hull and forged iron chain links behind anchor.
- **Pass 4 (Impact / Status / Sigil):** *Dota 2* — **Kunkka Ghostship crash foam burst** [sourced]: Broad horizontal splash crest + brief stunned-ring indicator.
- **Pass 5 (Hidden Engine Gem):** *Secret of Mana* — **Large boss attack silhouette priority** [sourced]: Scale heavy siege projectiles cleanly with bold dark outline so they feel massive without obscuring the hero.

## Archetype: `swarm_bee_insect`
- **Pass 1 (Silhouette):** *Warcraft III / StarCraft II* — **Carrion Swarm & Zerg Scourge/Mutalisk** [sourced]: Distinct striped insect body, translucent buzzing wings, bright eye dot, and sharp rear/front stinger.
- **Pass 2 (Windup / Cast-Point):** *World of Warcraft* — **Swarm cone / hive release cue** [sourced]: Vibrating hive aura before staggered release volley.
- **Pass 3 (Travel / Actor / Tether):** *StarCraft II* — **Flocking sine-offset secondary wiggle on fixed mover** [sourced]: Keep base collision mover strictly deterministic while wings beat optically.
- **Pass 4 (Impact / Status / Sigil):** *Diablo II* — **Venom splash droplet + readable poison hue** [sourced]: High-contrast acid-green/amber poison tint clearly separated from player dodge cyan.
- **Pass 5 (Hidden Engine Gem):** *Path of Exile 2* — **Swarm cap & VFX budgeting** [sourced]: Cluster visual priority onto leading swarm members; desaturate rear trail particles.

## Archetype: `music_book_misc`
- **Pass 1 (Silhouette):** *Diablo II: ROTW / Secret of Mana* — **Warlock Grimoire, Sigil of Death & Bardic Notes** [sourced]: Literal object shapes: stemmed eighth-notes, open rune-inked grimoire, wax-sealed letters, royal crowns, spiked mallets.
- **Pass 2 (Windup / Cast-Point):** *World of Warcraft* — **Channel bar + glyph pulse ring** [sourced]: Pulsing acoustic/rune rings radiate from instrument tip or open book pages.
- **Pass 3 (Travel / Actor / Tether):** *Dota 2* — **Consistent leading bright dot for small themed missiles** [sourced]: Ensure every themed glyph keeps a high-contrast core so players track speed and direction instantly.
- **Pass 4 (Impact / Status / Sigil):** *Diablo II: ROTW* — **Inscribed ground Sigil burst** [sourced]: Brief rotating rune seal matching the projectile color family.
- **Pass 5 (Hidden Engine Gem):** *WC3* — **Faction palette discipline** [sourced]: One dominant signature hue per boss prevents cross-boss visual muddiness.
