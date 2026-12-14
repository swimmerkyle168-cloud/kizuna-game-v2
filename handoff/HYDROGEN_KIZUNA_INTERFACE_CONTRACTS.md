# HYDROGEN KIZUNA INTERFACE CONTRACTS

## 1. Item Art Engine (`src/game/item_art_engine.mjs`)
- `resolveItemArtRecipe(item, variantIndex = 0)` -> returns deterministic `{ primaryShape, guard, handle, pommel, motif, material, accentMaterial, auraStyle, auraIntensity, bossOwner }`
- `drawItemArtworkToCanvas(ctx, item, size, { auraOn, variantIndex, showStars })`
- `sharedItemIconAtlas.getIconCanvas(item, size, { auraOn, variantIndex })` / `getIconDataUrl(...)`
- `getCanonicalWeaponRangePx(itemOrType, stats)` -> exact combat physics range (`250–450px`, `0` for Shield/Charm)
- `getCanonicalSpellInfo(item)` -> `{ present, incompleteFlag, name, activation, pattern, cooldown, rangePx, rangeLabel, desc }`

## 2. Stash & 3-Item Extraction (`src/game/save_codex.mjs`)
- `isStashUnlocked(saveData)` -> `Boolean(saveData.stashUnlocked || saveData.stats?.victories >= 1)`
- `extractItemsToStash(saveData, selectedItems)` -> enforces `isStashUnlocked` AND `selectedItems.length <= 3`, stamps `extractedAt`, caps vault at 60.
- `withdrawStashItem(saveData, index)` -> moves item from `saveData.stash` into pre-run loadout before starting wave.

## 3. Tooltip Contract (`KIZUNA.html`)
- Triggers: Mouse hover, keyboard `focusin`, gamepad/touch selection.
- Required fields: Item Name + Stars, Rarity + Class + Boss Origin (if signature), Individual Cached Artwork, Base Stats + `[Min–Max]`, Trait Stats, Special Spell + Range/Cooldown (or `INCOMPLETE_UNIQUE_ITEM_DATA` notice), Canonical Weapon Range, Set Bonuses, Flavor Text, Equipped Comparison Deltas.
