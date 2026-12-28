# Weapon Design & Historical Martial Arms — Master Art Department Reference

> **Physical Weapon Contract:** Every blade, polearm, hammer, bow, shield, and chain weapon in KIZUNA must define **CONSTRUCTION LOGIC**, **MATERIAL IDENTITY**, **SILHOUETTE**, **HAND GRIP**, **PIVOT**, **SOCKETS (`WEAPON_SOCKET_R` / `WEAPON_TIP_R`)**, **ANIMATION INERTIA**, **CONTACT GEOMETRY**, and **LORE ORIGIN**—while strictly preserving canonical KIZUNA boss and player attack identities.

---

## 1. Museum-Verified Historical Arms (9-Field Evidence Cards)

### Japanese *Katana / Wakizashi / Tachi* & *Yumi* Longbow
- **SOURCE:** Tokyo National Museum & The Met Arms & Armor.
- **ARTIST/DESIGNER:** Kamakura–Edo Japanese Swordsmiths (e.g., Masamune / Bizen traditions).
- **WORK:** Differentially hardened *uchigatana* & *wakizashi* mountings (*koshirae*); asymmetric composite bamboo *yumi* bows.
- **DATE/PERIOD:** 13th–18th centuries.
- **CULTURAL CONTEXT:** High-precision cutting and draw-stroke (*iaijutsu*) martial traditions prioritizing blade balance near the guard and lightning release.
- **OBSERVED TECHNIQUE:** Gentle *sori* spine curvature; full tang (*nakago*) pinned through wooden grip (*tsuka*) with bamboo *mekugi* peg; brass *habaki* collar wedging blade cleanly into scabbard; patinated *shakudo* *tsuba* handguard; diamond-braided *tsuka-ito* over rayskin; frosty crystalline *hamon* temper line.
- **CONSTRUCTION PRINCIPLE:** Balance point sits ~10–14 cm ahead of the *tsuba*—allowing crisp wrist-snap acceleration and abrupt stop recovery.
- **KIZUNA APPLICATION:** Directly governs **`seppukublade`** (`CALIBRATION_8_RECIPES`), **Ronin `A01–A05` blade sweeps**, and **Ronin `A07` Yumi Longbow OHK** (asymmetric grip positioned ~1/3 from lower bow limb!).
- **CONFIDENCE:** `HIGH (Documented museum collection)`.

### European Longsword, Poleaxe, War Hammer & Crossbow
- **SOURCE:** Wallace Collection (London) & Royal Armouries (Leeds).
- **ARTIST/DESIGNER:** 14th–16th-century European bladesmiths & guild armourers.
- **WORK:** Oakeshott Type XVa / XVIIIb Longswords; 15th-century Footman's Poleaxe; Windlass Steel Crossbow.
- **DATE/PERIOD:** c. 1350–1550.
- **CULTURAL CONTEXT:** Anti-armour battlefield engineering balancing thrusting rigidity, percussive mass, and reach leverage.
- **OBSERVED TECHNIQUE:** Pronounced **distal taper** (thick diamond cross-section near crossguard tapering thin to the tip) + central **fuller** groove reducing dead weight; heavy wheel/scent-stopper **pommel** counter-balancing the blade; iron **langets** riveted 30 cm down ash polearm shafts so heads never shear off on heavy impact.
- **CONSTRUCTION PRINCIPLE:** Heavy percussive weapons (hammers, mallets, anchors) concentrate mass at the strike head—requiring **visibly longer anticipation windup (`releaseT ~ 0.42`) and wider follow-through overshoot** than light swords (`releaseT ~ 0.32`).
- **KIZUNA APPLICATION:** Calibrates **King Wobble's Royal Mallet (`releaseT = 0.42`)**, **Hollow Warden's rusted broadsword**, **Brinebeard's chained anchor**, and Item Forge hammers/crossbows.
- **CONFIDENCE:** `HIGH (Documented museum collection)`.

### Chain, Tether & Flexible Martial Weapons (*Kusarigama*, Meteor Hammer, Naval Grapnel)
- **SOURCE:** Edo Japanese *Bujutsu* archives, Chinese *Wushu* soft-weapon manuals, & Maritime Museum grapnel collections.
- **ARTIST/DESIGNER:** Historical naval & martial craft guilds.
- **WORK:** Weighted chain-sickle (*kusarigama*), rope dart / meteor hammer, forged iron boarding grapnel & anchor chain.
- **DATE/PERIOD:** 15th–19th centuries.
- **CULTURAL CONTEXT:** Range control, entanglement, and sudden directional pulling against armoured opponents.
- **OBSERVED TECHNIQUE:** Heavy weighted end drives circular centrifugal spin; chain links stay **slack in a catenary curve at rest**, snap **rigidly taut along a straight line under pull/impact**, and emit bright contact sparks on metal clash.
- **CONSTRUCTION PRINCIPLE:** Never render flexible weapons as stiff sticks—tension visibly changes chain curvature from slack sag to taut line!
- **KIZUNA APPLICATION:** Direct blueprint for **Brinebeard `A02` Chained Anchor Hook & Reel**, **Pork King `A04` Meat-Hook**, and **Isoka `A05/A06` Bungee Gum elastic tension**.
- **CONFIDENCE:** `HIGH (Documented craft & physics)`.

---

## 2. Weapon Mass-Class Animation & Socket Rules for Anvil2D
| Weapon Mass Class | Grip & Socket Anchor | Anticipation / Snap / Overshoot | Contact & Impact Cue |
|---|---|---|---|
| **Light Blade / Dagger / Card** (`seppukublade`, `Isoka`) | Single-hand wrist pivot (`WEAPON_SOCKET_R`) | Quick snap (`releaseT ~ 0.28–0.32`), minimal lag, razor smear arc. | Crisp high-pitch glint + `2f` bright slash flash. |
| **Balanced Sword / Spear** (`Ronin`, `Happi`) | Two-hand or strong single-hand hilt lock | Coiled shoulder load (`releaseT ~ 0.32–0.35`), taut crescent trail, clean backswing (`cancelAt ~ 0.62`). | Sparks along cutting edge + `3f` visual hitstop. |
| **Heavy Hammer / Anchor / Cleaver** (`Wobble`, `Brinebeard`, `Pork King`) | Offset shaft lever grip + hip counterweight | Deep body crouch (`releaseT ~ 0.42–0.46`), heavy head lag → downward crush → wide overshoot settle. | Ground dust/stone-shard burst + `4f` visual hitstop + shock ring. |
| **Bow / Crossbow / Arcane Focus** (`Ronin A07`, `Frost`, `Lina`) | Off-hand brace (`HAND_CAST_L`) + draw tension | Visible string draw / crystal charge contraction → instant recoil kick. | Directional filament streak + origin muzzle flare. |
