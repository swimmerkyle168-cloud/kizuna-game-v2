# Kizuna finished sprites

Source: the authoritative KizunaCleaned package (canonical Oct 23 build).
Nothing here was modified, only copied into this zip.

## png-renders/ — 156 PNGs
Rendered poses for 26 characters, 6 poses each:
idle, damage, death, release, travel, warning.
Characters: bananaking, brinebeard, conductor, crystalwarden, dreadnought,
frost, gargantua, gatekeeper, hollowwarden, honeybear, indie, jester,
leviathan, librarian, moonhowl, oracle, pip, pop, porkking, pyre, ronin,
starweaver, sugarwitch, thornregent, vespa, wobble.

## dense-frames/ — 1,529 DENSE sprite-frame JSON files
The actual sprite data as shipped (w/h dimensions plus dense pixel data).
Breakdown of the categories you asked about:
- DENSE_BOSSPROJ_* — 25 boss projectiles (every boss except Vespa,
  the player character, who has no boss projectile).
- DENSE_PICKUP_* — 9 items: bomb, gem, gift, gold, heart, orb, shadow,
  tomato, wisp.
- DENSE_WINDUPPULL_* — 37 player projectile variants (pea, ice, fire,
  homing, pierce, tri, split, rapid, and combos).
- DENSE_ATKWINDUP_* — 189 boss attack windups.
- The rest are base character sprites (pyre, jamina, vespa, wobble...),
  weapons (sword, spear, dagger, staff, wand, crossbow, slingshot,
  cannon, javelin), and other shipped frames.

## Deliberately NOT included
- Live browser screenshots (live-chrome/firefox/edge-*.png): test
  screenshots, not sprites.
- UI screenshots (settings, desktop-duo, narrow-notice).
- Code (rendering/item-art-registry.js, sprite-details.js, projectile
  and pickup logic): sprites only, as asked.
- Tileset/font data (TILE8, TILE16, FREE_B64, OINK_B64): not sprites.
  Say the word if you want those added.
