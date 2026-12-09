KIZUNA — HOW ITEMS SHOULD BE DESIGNED TO LOOK

Read the handoff Parts 1-4 first, then the item files (items-unique.md, items-mythic.md, items-set.md, items-traits-sets.md).
The Excel is the authority for every item's numbers. This file is the look rule: how an item's appearance is decided by its name, its stats, its trait, and its sprite.

## The one rule

An item's look is its stats made visible. A player who has never read the tooltip should be able to tell, from the sprite alone: what kind of thing it is, what element it is, and what it does. If the sprite does not say that, the design is wrong, no matter how pretty it is.

## The theming chain (every item, in order)

Name, element, material, shape, color, glyph, spell pattern. Each step follows from the one before it. Never skip a step, never pick a step that fights the one before it.

1. NAME. The name is the idea. It tells you the story and the shape. "Night Javelin" is a javelin that belongs to the night. "Cinder Crown" is a crown made of cinder. "Anti-Magic Shield" is a shield that unmakes magic. The name is never decoration; it is the brief.
2. ELEMENT. Every item has one element: physical, fire, ice, void, or lightning. The element sets the color family and the material. Fire is warm orange, gold, and red. Ice is pale blue and white. Lightning is bright yellow-white and violet. Void is dark navy, black, and cold purple. Physical is the material itself: steel, wood, bone, leather, in its natural colors.
3. MATERIAL. The element plus the type gives the material. A fire sword is not a steel sword painted orange; it is forged from ember and ash. An ice shield is not a steel shield painted blue; it is cut from glacier ice. A void charm is not a dark gem; it is a piece of nothing that holds its shape. The material is what the thing is made of, and the sprite must show it.
4. SHAPE. The type gives the shape, and the shape must read at a glance. A shield is a broad face with a rim. A sword is a long straight blade. A dagger is short and pointed. A wand is a thin rod with a tip. A crossbow is a horizontal bow with a stock. A javelin is a long thin spear. A staff is a tall rod. A spear is a long shaft with a head. A charm is small and worn: a pendant, a crown, a ring, a belt. If the shape does not read as its type at 48 cells, redraw it.
5. COLOR. Color comes from the element and the material, never from a free choice. Fire items are warm. Ice items are pale and cold. Lightning items are bright and sharp. Void items are dark with one cold bright accent. Physical items use the material's own color, with the element color only where the trait or spell puts it. The title color in the tooltip follows the rarity, not the element: unique #ff8c1a, mythic #ff3df2, set #37ff8b.
6. GLYPH. The sprite is ASCII. The glyph vocabulary for named items is ★ ◆ + * # ^ o x = v, and the glyphs actually used in the 233 consts are # % * + : @. Density comes from luminance, color comes from the source hue. A bright edge gets a dense glyph (#, @). A dark hollow gets a sparse glyph (., :). A hot core gets the brightest color. The glyphs draw the shape; the colors draw the material.
7. SPELL PATTERN. The item's spell decides the projectile and the effect shape, and the pattern must match the item's look. A single-pattern item fires one bolt that looks like the item's material. A spiral item (Night Javelin) throws a spiral. A ring item throws a ring. A fan item throws a fan. The projectile is the item's material in flight. It is never a generic glow.

## What makes a unique item special

A unique item is special because it has a signature: a named spell or effect that only that item has, plus a name and a lore line that no other item shares.

- THE SIGNATURE. 185 of the 233 items have a periodic signature spell that auto-casts (ITEM_SIG_SPELL). 10 shields have a When-Struck spell that fires at 25% when the bearer is hit. 26 have a named non-periodic effect. 12 have no spell in code. The signature is the item's identity. It is what the item is FOR. The sprite and the spell must be the same thing in two forms: the item looks like what it does, and it does what it looks like.
- THE TRAITS. Every item carries traits. 174 items carry 4 traits, 59 carry 5. A trait is a stat with a visual tell (see the trait table below). The traits are the item's stats; the signature is the item's soul. Do not confuse them: a trait makes the item stronger, the signature makes the item itself.
- THE NAME AND LORE. The name is the item's identity in one line. The lore is one or two lines below the stat block in the tooltip, italic #777777, in curly quotes. The lore never explains the stats; it tells you what the thing is. "It doesn't block magic. It unmakes it." "It flies in the dark. The dark delivers." "Lina Reverse's crown. Warm to the touch, forever." The lore and the sprite must agree. If the lore says warm and the sprite reads cold, one of them is wrong.
- THE RARITY COLOR. The tooltip title is the rarity color: unique #ff8c1a, mythic #ff3df2, set #37ff8b. The sprite does not change color by rarity; the rarity is shown in the title, not painted onto the item.

## The trait-to-visual table (what each trait looks like)

Each trait family has a visual tell. When you draw the item, show the tell.

- Swift / Haste (fire rate): the item looks fast. Thin lines, swept-back edges, motion lines, a forward lean. Nothing bulky.
- Heavy (AoE size): the item looks big and heavy. Thick shapes, a wide head, a broad face. It reads as mass.
- Sturdy (Max HP +1): the item looks solid. Thick rims, reinforced edges, a dense core. It reads as something that holds.
- Greedy / Lucky / Treasure (Magic Find): the item looks valuable. Gold, gems, shine, a bright glint. It reads as treasure.
- Vamp (life steal): the item looks hungry. Dark red, a mouth or a fang, a drip. It reads as something that drinks.
- Ember / Ignite (fire): the item looks hot. Orange and red, flame tongues, ember glow, a warm core. Fire patches and ignite spread from it.
- Brittle / Glacial (frost): the item looks cold and sharp. Pale blue, white, crystal edges, frost feathers. It reads as something that bites and breaks.
- Piercing: the item looks sharp and long. A needle point, a thin spike, a straight line. It reads as something that goes through.
- Ironclad (armor): the item looks armored. Plates, bands, rivets, a thick rim. It reads as something that stops hits.
- Quick (bullet speed): the item looks aerodynamic. A narrow profile, a pointed tip, a clean line. It reads as something that flies straight.
- Seeking (homing): the item looks aware. An eye, a curve that bends, a seeking tip. It reads as something that finds its target.
- Voltaic (lightning): the item looks charged. Bright yellow-white, crackle lines, a sharp spark. Static charge and overload live in it.
- Null (void): the item looks like a hole. Dark navy and black, one cold bright edge, a sense of absence. Mini singularity and rift live in it.
- Toxic (poison): the item looks venomous. Sick green, drips, bubbles, a cloud. Venom stacks and toxic cloud live in it.
- Fleet (move speed): the item looks light. Thin, small, a feather or a wing, nothing dragging. It reads as something that moves.
- Quickening (cooldown reduction): the item looks wound up. A coil, a gear, a tight spiral. It reads as something ready to fire again.
- Twin Fangs / Split Shot (multishot): the item looks doubled. Two heads, two points, a fork. It reads as something that throws more than one.
- Precise (crit): the item looks exact. A single sharp point, a crosshair, a clean edge. It reads as something that hits one spot.
- Grief (flat damage): the item looks heavy and plain. No shine, no trick, just mass and an edge. It reads as something that hurts because it is heavy.

## The element style guide (what each element looks like)

- FIRE (23 items): warm. Orange, gold, red, ember. Flame tongues, glowing cores, ash, cinder. The material is hot. The spell is fire: patches, ignite, auras, meteors. Example: Cinder Crown, a fire charm, gold and orange, warm core, HOLY FIRE AURA always on.
- ICE (20 items): cold. Pale blue, white, crystal. Sharp edges, frost feathers, clear ice. The material is frozen. The spell is frost: vulnerability, deep freeze, shards, blizzards.
- LIGHTNING (16 items): bright. Yellow-white, violet, crackle. Sharp sparks, jagged lines, a charged tip. The material is live wire. The spell is lightning: static charge, overload, chain.
- VOID (17 items): dark. Navy, black, cold purple, one cold bright accent. A hole, a rift, an absence with an edge. The material is nothing holding shape. The spell is void: singularity, rift, unmaking. Example: Anti-Magic Shield, a void shield, dark with a cold edge, UNMADE on being struck.
- PHYSICAL (157 items): the material itself. Steel, wood, bone, leather, gold, gem. Natural colors. The element color appears only where the trait or the spell puts it. A physical sword is steel; its fire trait is the ember on the blade, not the whole blade painted orange.

## The type style guide (what each type reads as)

- SHIELD (29): a broad face with a rim and a boss. Reads as defense. Held in front of the body. When-Struck spells fire from the shield face.
- SWORD (26): a long straight blade with a guard and a grip. Reads as a cut. Held at the side, swung in an arc.
- DAGGER (22): short, thin, pointed. Reads as a stab. Held close, quick.
- WAND (22): a thin rod with a tip (gem, claw, flame). Reads as a cast. The tip is where the spell is born.
- CROSSBOW (21): a horizontal bow on a stock. Reads as a shot. The bolt leaves from the front.
- JAVELIN (21): a long thin spear. Reads as a throw. The whole weapon flies.
- STAFF (21): a tall rod with a head. Reads as a channel. The head is where the spell gathers.
- SPEAR (21): a long shaft with a head. Reads as a thrust. The head is the point.
- CHARM, neck (50): small and worn. A pendant, a crown, a ring, a belt, a collar. Reads as an aura or a passive. It is not held; it is worn, and its effect is around the bearer. Always-on auras (Cinder Crown) and periodic spirals live here.

## What to build per item (the deliverables)

Every one of the 233 items needs, in this order:

1. HELD VIEW. The item as Sev holds it (or as it sits in the hand slot). This is the main sprite. Grid: ITEM_STANDARD 64x64 or 72x72.
2. EQUIPPED VIEW. The item as worn or carried (neck slot: on the body; hand slot: in the hand). All 233 need this. None have it yet.
3. PROJECTILE. If the item has a pattern (191 do), the projectile sprite in that pattern's shape, in the item's material and element. Grid sized to source.
4. AOE / EFFECT. If the item has an AoE or an aura (26 definitely need AoEs; auras like HOLY FIRE AURA need a visible ring), the ground or aura shape.
5. INVENTORY ICON. A small readable icon, ITEM_SMALL 48x48. None of the 233 have a standalone icon on disk yet.
6. TOOLTIP. Name in the rarity color, stat block, traits, spell line, lore below in italic #777777 with curly quotes. The tooltip is part of the design, not an afterthought.

Production order (already set): Shields, Swords, Daggers, Wands, Crossbows, Javelins, Staffs, Spears, Charms, then mythic cross-check, then set-form validation. Weapons first (hardest assets); charms last. Worked benchmarks, in order: Anti-Magic Shield (shield, When-Struck 25%, single 400px), Night Javelin (ranged, NIGHT SPIRAL periodic 10s, spiral), Cinder Crown (charm, HOLY FIRE AURA always-on 120px).

## What NOT to do

- Do not paint an item its element color all over. The material is the item; the element is the accent, the trait, and the spell. A physical sword with a fire trait has an ember on the blade, not an orange sword.
- Do not give two items the same silhouette. Each named item must be distinguishable at a glance. If two swords read the same, one of them is wrong.
- Do not draw the spell as a generic glow. The spell is the item's material in flight or in effect. A fireball from a fire sword looks like the sword's fire, not like any fireball.
- Do not invent a spell, a trait, or a pattern. If the Excel says "None in code", the item has no spell. If it says a pattern, use that pattern.
- Do not make the icon a shrunken copy of the held view. The icon is its own drawing, readable at 48x48.
- Do not change the name, the lore, or the rarity color. Those are the item's identity.

## Worked examples (the three benchmarks)

- ANTI-MAGIC SHIELD (unique, Shield, void, hand slot). Base: Armor +10%. Traits: Null, Ironclad, Sturdy, Fleet. Spell: UNMADE, Shield spell, When-Struck 25%, single, 400px. Lore: "It doesn't block magic. It unmakes it. The wardens' last resort." Look: a broad dark void shield, navy and black, one cold bright edge, a thick rim (Ironclad, Sturdy), a light fast feel (Fleet), and the Null tell: a hole, a rift, an absence. The spell fires from the shield face when struck: a void unmaking, not a block.
- NIGHT JAVELIN (unique, Javelin, physical, hand slot). Base: Bullet Speed +10%. Traits: Precise, Quick, Swift, Fleet. Spell: NIGHT SPIRAL, periodic 10s, spiral pattern. Lore: "It flies in the dark. The dark delivers." Look: a long thin dark javelin, narrow profile (Quick), swept-back lines (Swift), a single exact point (Precise), light and fast (Fleet). The spell is a spiral of dark javelins, the weapon's own shape in flight.
- CINDER CROWN (unique, Charm neck, fire, neck slot). Base: Max HP +2. Traits: Ember, Sturdy, Ironclad, Treasure. Spell: HOLY FIRE AURA, always-on, enemies within 120px take damage every 60 frames. Lore: "Lina Reverse's crown. Warm to the touch, forever." Look: a crown, gold and orange, warm core, ember glow (Ember), thick and solid (Sturdy, Ironclad), a bright glint (Treasure). Worn, not held. The aura is a warm ring around the bearer, the crown's own fire.
