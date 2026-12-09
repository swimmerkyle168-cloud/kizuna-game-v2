KIZUNA — ALL 7 ATTACKS FOR EVERY BOSS MADE SO FAR

Source: Untitled_spreadsheet__6.xlsx (Kyle's own words), Sheet1. Every attack below is copied verbatim from that sheet. Nothing is rewritten, nothing is invented.
Match check against the master workbook (KIZUNA-26-BOSS-ART-ANIMATION-MASTER_1.xlsx, 140 attacks): 139 of 140 slots match Spreadsheet 6 word for word. The one difference is Sora Gateguard Attack 4: the master workbook adds the words 'while staying still' at the end. Pip, Pop, and Indie Jones have attacks in Spreadsheet 6 but no rows in the master workbook yet. Crystal Warden, Hollow Warden, Storm, and Pork King have no attacks anywhere yet.

How to read an entry: the attack text is Kyle's words from Spreadsheet 6. Where the boss is in the master workbook, the bullet-hell class, telegraph, projectile spawn and behavior, collision, and dodge read are listed under it, from the master workbook.

# Lina Reverse (lina_reverse) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

regular projectile she casts a fireball

- Asset: LINA_REVERSE_A01. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - implied by 'casts'; exact socket NOT SPECIFIED IN EXCEL.
- Projectile behavior: straight.
- Collision: projectile body (fireball).
- Dodge read: Fireball travels in a straight line - step sideways out of its path..

## Attack 2

she summons 8 fireballs around her in a 360 then they fly out in a linear aline with each fireball placed in equal distance apart in a circle around lina

- Asset: LINA_REVERSE_A02. Class: PROJECTILE.
- Telegraph: YES, type RING, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss body - 8 fireballs form in a circle around her.
- Projectile behavior: ring burst - 8 projectiles fly out linearly, evenly spaced.
- Collision: projectile bodies (8 fireballs).
- Dodge read: Fireballs ring out from the boss in all directions - get out of the ring radius or stand in a gap between fireballs..

## Attack 3

she casts a sold ring of fire in a nova around her like diablo 2

- Asset: LINA_REVERSE_A03. Class: AOE_FIELD.
- Telegraph: YES, type RING, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee/AoE (ring forms around boss).
- Projectile behavior: N/A - melee (expanding fire ring).
- Collision: expanding ring (fire nova).
- Dodge read: Ring expands outward from the boss - move away from the boss before it reaches you..

## Attack 4

she has a flamethrower type spell where she shoots a flamethrower with her hands at you

- Asset: LINA_REVERSE_A04. Class: CHANNEL.
- Telegraph: YES, type CONE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hands - flamethrower from her hands.
- Projectile behavior: N/A - channel (continuous stream, aimable cone).
- Collision: stream cone (flame).
- Dodge read: Flame stream sweeps a cone in front of her - stay out of the cone or behind her while she channels..

## Signature Attack 1

she casts a meteor with a telegraph of 5 s, and 3-4 metoers of a smaller aoe pepper the area for aoe dmg

- Asset: LINA_REVERSE_A05. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (meteor falls from above into the marked zone).
- Projectile behavior: N/A - AoE (meteor impact + 3-4 smaller meteors pepper the area).
- Collision: floor zone (meteor impact circle).
- Dodge read: Meteor telegraphs for 5 s in concept - step out of the marked circle before impact; the smaller meteors mark their own circles..

## Signature Attack 2

a fireseal traditional chinese charcter with a circle in flame is made with a 5 s telegraph then it erupts with fire and anyone in the aoe is hurt byh the flames

- Asset: LINA_REVERSE_A06. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (fireseal forms on the floor, then erupts).
- Projectile behavior: N/A - AoE (seal erupts with fire inside the circle).
- Collision: floor zone (fireseal circle).
- Dodge read: The seal circle shows for 5 s in concept - stand outside the circle when it erupts..

## OHK Attack

she raises her arm to telegraph like 4 s and a thin blue lightning beam shoots out its narrow long telegraph so its fair

- Asset: LINA_REVERSE_A07. Class: CHANNEL.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - raises her arm, beam fires from the raised hand.
- Projectile behavior: N/A - channel (thin beam, OHK).
- Collision: beam body (thin lightning beam).
- Dodge read: Thin blue beam on a narrow long line - step off the line; the beam is thin and the hitbox is smaller than the visual..


# Frost Warden (frost_warden) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

regular projectile takes 2 s to summon cause she materializes a frost bolt but when it hits it does dmg and slows

- Asset: FROST_WARDEN_A01. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - materializes a frost bolt (summoned during windup).
- Projectile behavior: straight.
- Collision: projectile body (frost bolt).
- Dodge read: Bolt travels straight - step sideways; it slows on hit so do not trade hits..

## Attack 2

she takes time to summon a larger frost orb and she throws it at the player 2-3 s animation and when it reaches end range it explodes into shards of frost damaging and slowing

- Asset: FROST_WARDEN_A02. Class: PROJECTILE.
- Telegraph: YES, type MULTI (LINE + CIRCLE), duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws a larger frost orb.
- Projectile behavior: straight, explodes into shards at end range.
- Collision: projectile body (orb) + shard burst at end range.
- Dodge read: Orb travels straight - step sideways; at end range it bursts into shards, so do not stand at the orb endpoint..

## Attack 3

she has a solid frost ring around her ppl who hit are slowed and dmgd

- Asset: FROST_WARDEN_A03. Class: AOE_FIELD.
- Telegraph: YES, type RING, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (frost ring around the boss).
- Projectile behavior: N/A - AoE (persistent ring; contact slows + damages).
- Collision: floor zone (ring around boss).
- Dodge read: Ring circles the boss - do not touch the ring; fight from outside it..

## Attack 4

she creates ice circle around the player with 3 large openings for the player to run through if hit the ice barrier they bounce back and are slowed

- Asset: FROST_WARDEN_A04. Class: AOE_FIELD.
- Telegraph: YES, type RING, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (ice circle forms around the player).
- Projectile behavior: N/A - AoE (barrier ring with 3 openings; touch = bounce back + slow).
- Collision: floor zone (ice barrier ring).
- Dodge read: Ice circle forms around you with 3 large openings - run through an opening before the barrier closes; do not touch the wall..

## Signature Attack 1

she casts an aoe telegraph for 5 s and a blizzard of frost hail come down for 3-4 s she has to be still while doin this and she is channelling

- Asset: FROST_WARDEN_A05. Class: CHANNEL.
- Telegraph: YES, type ZONE_FILL, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (blizzard hail falls into the telegraphed zone).
- Projectile behavior: N/A - channel (hail falls 3-4 s while she channels, still).
- Collision: floor zone (hail area).
- Dodge read: Hail zone is marked for 5 s in concept - leave the zone before the hail starts; she cannot move while channeling..

## Signature Attack 2

a line in front of her shows blue or something like frost and then 4 s arrives and ice spikes like maybe 4-5 in the same diameter as the width of the line not too wide and it shoots once ice spike at a time in a line til the end of the range

- Asset: FROST_WARDEN_A06. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: floor line in front of her - spikes fire along the marked line.
- Projectile behavior: straight, sequential - 4-5 spikes fire one at a time along the line to end of range.
- Collision: projectile bodies (ice spikes, sequential).
- Dodge read: A blue line marks the path - step off the line; spikes fire one at a time, so the line stays dangerous until the last spike..

## OHK Attack

she takes 4 summons a large ice crystal in the middle between her and the player it takes 3 s to shatter and 8 slow moving small aoe easy to dodge ice shards come out in a small range

- Asset: FROST_WARDEN_A07. Class: SUMMON+PROJECTILE.
- Telegraph: YES, type CIRCLE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: midpoint between boss and player - large ice crystal summoned there.
- Projectile behavior: stationary summon (crystal, 3 s to shatter) then 8 slow small AoE shards.
- Collision: summoned unit (crystal) + shard burst (8 small AoE shards).
- Dodge read: Crystal forms between you and her and shatters after 3 s - move away from the crystal; the 8 shards are slow and small, dodge each one..


# Moonhowl (moonhowl) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

lunging attack with 3 rapid strikes of claws

- Asset: MOONHOWL_A01. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (claw strikes during the lunge).
- Projectile behavior: N/A - melee (lunging, 3 rapid claw strikes).
- Collision: boss body + weapon arc (claws).
- Dodge read: He lunges at you with 3 rapid claw strikes - move sideways out of the lunge line, not backward..

## Attack 2

lunging pounce attack that slows and deals damage

- Asset: MOONHOWL_A02. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (pounce body collision).
- Projectile behavior: N/A - melee (lunging pounce; hit slows + damages).
- Collision: boss body (pounce).
- Dodge read: He pounces in a straight line - step sideways out of the pounce line..

## Attack 3

a howl attack that damages in a small aoe and gives moonhowl a stronger attack diminishing returns

- Asset: MOONHOWL_A03. Class: AOE_FIELD+SELF_BUFF.
- Telegraph: YES, type CIRCLE, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (howl damages a small area around him).
- Projectile behavior: N/A - AoE (small area damage + self-buff: stronger attack, diminishing returns).
- Collision: floor zone (howl area around boss).
- Dodge read: Howl hits a small area around him - step out of the circle; after the howl his next attack is stronger, so do not stand next to him..

## Attack 4

tries to circle to the back of player if can not after 4 s then pounce attack

- Asset: MOONHOWL_A04. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (circles to the player back, then pounces).
- Projectile behavior: N/A - melee (reposition 4 s, then pounce if behind).
- Collision: boss body (pounce).
- Dodge read: He tries to circle behind you for 4 s - keep turning to face him; if he gets behind you he pounces, so step sideways..

## Signature Attack 1

swipes the ground to throw boulders telegraphed by 3 s, 3 boulders decent aoe and if player is hit dmg and slowed

- Asset: MOONHOWL_A05. Class: PROJECTILE+AOE_FIELD.
- Telegraph: YES, type MULTI (LINE + CIRCLE), duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hands - swipes the ground to throw boulders.
- Projectile behavior: lobbed arc - 3 boulders thrown, decent AoE on landing.
- Collision: projectile bodies (boulders) + impact zones.
- Dodge read: Boulders are telegraphed for 3 s - watch the landing circles and step out of them; getting hit slows you..

## Signature Attack 2

channels for 4 s to summon the moon to break apart and drop the broken part in an aoe circle

- Asset: MOONHOWL_A06. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (moon fragment drops into a circle).
- Projectile behavior: N/A - AoE (single drop after a 4 s channel).
- Collision: floor zone (drop circle).
- Dodge read: He channels for 4 s, then a moon fragment drops in a marked circle - step out of the circle..

## OHK Attack

charges up showing paw getting red then does a quick telegraphed straight lunge that takes like 5 s and linear also pauses for 2 s at end of attack only dmgs if collided with smaller attack box than showing that way easy to dodge

- Asset: MOONHOWL_A07. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - melee (paw turns red, then a straight lunge).
- Projectile behavior: N/A - melee (quick straight lunge; 2 s pause after; hitbox smaller than the visual).
- Collision: boss body (lunge; smaller hitbox than the visual).
- Dodge read: His paw turns red, then he lunges in a straight line - step sideways; the hitbox is smaller than he looks, so a close dodge works..


# Isoka (isoka) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

throws a card projectile at you

- Asset: ISOKA_A01. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws a card.
- Projectile behavior: straight.
- Collision: projectile body (card).
- Dodge read: Card flies straight at you - step sideways..

## Attack 2

winds up by spreading a fan of cards then throwing them at you linearly like a fan of cardswould be thrown

- Asset: ISOKA_A02. Class: PROJECTILE.
- Telegraph: YES, type CONE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - fans cards, then throws them linearly.
- Projectile behavior: fan - multiple cards thrown linearly in a fan spread.
- Collision: projectile bodies (fan of cards).
- Dodge read: Cards fan out toward you - step out of the fan spread, not into the middle..

## Attack 3

fan of cards circle around him maybe 8-10? then they fly out around him but instead of shooting linearly they rotate around like blessed hammers from diablo 2 hammerdin

- Asset: ISOKA_A03. Class: PROJECTILE.
- Telegraph: YES, type RING, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss body - 8-10 cards circle around him, then fly out rotating.
- Projectile behavior: orbit - cards rotate around him like blessed hammers, then fly outward.
- Collision: projectile bodies (orbiting cards).
- Dodge read: Cards orbit around him in a ring - stay out of the ring path; the ring is the danger, not the boss..

## Attack 4

a card in his hand turns and glows and he lunges with the card out first telegraphed by the telegraph box and his visual cues

- Asset: ISOKA_A04. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (card in hand, lunges with the card out first).
- Projectile behavior: N/A - melee (lunge with glowing card).
- Collision: boss body + weapon (glowing card).
- Dodge read: The card in his hand glows, then he lunges - step sideways out of the lunge line..

## Signature Attack 1

throws a card with a rubber gum stuck to it so that the card can do a turn in the air 90 degrees and then goe for a short distance then dissapate Isoka must be still when this happens

- Asset: ISOKA_A05. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - throws a card with rubber gum stuck to it.
- Projectile behavior: turning - card flies, turns 90 degrees in the air, short distance, then dissipates.
- Collision: projectile body (card).
- Dodge read: The card turns 90 degrees mid-flight - do not assume a straight line; watch the turn and step out of the new path..

## Signature Attack 2

rubber wall where he throws two cards at a certain range and they create a wall with the rubber connecting the cards. if the palyer is hit by the cards they get damaged but if they get hit by the rubber gum wall they get stuck for 1s

- Asset: ISOKA_A06. Class: PROJECTILE+AOE_FIELD.
- Telegraph: YES, type MULTI (LINE + ZONE_FILL), duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hands - throws two cards that anchor a rubber wall between them.
- Projectile behavior: straight (cards) + stationary field (rubber wall between the cards).
- Collision: projectile bodies (2 cards) + field (rubber wall; touch = stuck 1 s).
- Dodge read: Two cards fly out and a rubber wall forms between them - dodge the cards, then do not touch the wall or you are stuck for 1 s..

## OHK Attack

his hiar goes down eyes go red he raises his finger and fires a card thats red with black flames the wind up takes 5-6 s and the fire a card is somewhat fast but super telegraphed with the telegrapher thin like wow and the hitbox of course is smaller so it makes it fair

- Asset: ISOKA_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - raises a finger, fires a red card with black flames.
- Projectile behavior: straight, fast (OHK).
- Collision: projectile body (red card, OHK).
- Dodge read: Thin telegraph like a laser line, 5-6 s windup - step off the thin line; the hitbox is smaller than the card visual..


# Captain Brinebeard (captain_brinebeard) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

regular attack is he wields is fist runs in and tries to punch you

- Asset: CAPTAIN_BRINEBEARD_A01. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (runs in, fist punch).
- Projectile behavior: N/A - melee (run-in punch).
- Collision: boss body + fist (punch).
- Dodge read: He runs in to punch - step sideways out of his run line, not backward..

## Attack 2

takes an anchor out of his back and throws it at you then pulls it back if it hits you while he throws or brings it back you get dmgd

- Asset: CAPTAIN_BRINEBEARD_A02. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss back - takes an anchor from his back and throws it.
- Projectile behavior: boomerang - anchor flies out and is pulled back; damage on both legs.
- Collision: projectile body (anchor, out and back).
- Dodge read: Anchor flies out and comes back along the same line - dodge the line twice: once out, once back..

## Attack 3

he summons three whirlpools around the map and it takes 3 -4 s for a waterpool to erupt and deal dmg

- Asset: CAPTAIN_BRINEBEARD_A03. Class: AOE_FIELD.
- Telegraph: YES, type MULTI (3 circles), duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (3 whirlpools summoned around the map).
- Projectile behavior: N/A - AoE (pools erupt after 3-4 s, dealing damage).
- Collision: floor zones (3 whirlpool circles).
- Dodge read: Three whirlpools are marked - each erupts after 3-4 s, so leave every marked circle..

## Attack 4

takes his anchor swings it around in a circle and throws it but this time it just does a circle around him like a whirlwind gbarbarian but it gets larger for 3 full 360 turns but its somewhat slow cause he doesnt move

- Asset: CAPTAIN_BRINEBEARD_A04. Class: MELEE_COLLISION.
- Telegraph: YES, type RING, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (anchor swung in a circle around him).
- Projectile behavior: N/A - melee (whirlwind: 3 full 360 turns, circle grows, slow, boss does not move).
- Collision: weapon arc (anchor sweep, growing radius).
- Dodge read: Anchor sweeps a growing circle around him for 3 turns - stay outside the current sweep radius; he does not move, so the edge is safe..

## Signature Attack 1

calls in a barrage from his trusty pirate boat team a he raises his hand and a circle with a cross hair starts targetting the palyer it stops for 3 s so the player has 3s to run after the autoaim and then a pirateship shows and fires a barrage of cannon balls in that area to dmg it

- Asset: CAPTAIN_BRINEBEARD_A05. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (pirate ship barrage into a targeted circle).
- Projectile behavior: N/A - AoE (crosshair targets the player, stops 3 s, then cannonballs hit the area).
- Collision: floor zone (barrage circle).
- Dodge read: A circle with a crosshair tracks you for 3 s - run out of the circle; when it stops, the barrage falls where it stopped..

## Signature Attack 2

creates a water harpoon 3 of them and throws them he takes time to summon then like water to harpoon form then throws them in a icecream cone with the point towards the boss

- Asset: CAPTAIN_BRINEBEARD_A06. Class: PROJECTILE.
- Telegraph: YES, type CONE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hands - summons water, forms 3 harpoons, throws them.
- Projectile behavior: fan - 3 harpoons thrown in an ice-cream cone (point toward the boss).
- Collision: projectile bodies (3 harpoons).
- Dodge read: Three harpoons fan out toward you - step out of the cone spread..

## OHK Attack

he gathers a circle of water and it shoots the orb out in a slow way so palyers can dodge easy

- Asset: CAPTAIN_BRINEBEARD_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hands - gathers a circle of water, shoots the orb out.
- Projectile behavior: straight, slow.
- Collision: projectile body (water orb, slow).
- Dodge read: Orb is slow and easy to dodge - step sideways; its slowness is the point, do not speed it up..


# Ronin (ronin) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

iajutus horizon cut keep

- Asset: RONIN_A01. Class: MELEE_COLLISION.
- Telegraph: YES, type CONE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (iaijutsu horizon cut, sword arc).
- Projectile behavior: N/A - melee (single horizontal cut).
- Collision: weapon arc (sword cut).
- Dodge read: A horizontal cut sweeps in front of him - step behind him or out of the cut arc..

## Attack 2

horizantal windslash where his slash creates a projectile of wind in the form of a blade at the player

- Asset: RONIN_A02. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss sword - slash creates a wind blade projectile.
- Projectile behavior: straight (wind blade).
- Collision: projectile body (wind blade).
- Dodge read: A wind blade flies at you in a straight line - step sideways..

## Attack 3

triple slash where he throws three rapid slashes which create three slash projectiles towards the player these projectiles are shot in a way where he fires the first slash at the player the fires a second one after readjust for .5s then a third one after .5 s so that the blade projectiles are never overlapping each other but seem as if they come from threeslashes but one chain attack

- Asset: RONIN_A03. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss sword - three slashes create three slash projectiles.
- Projectile behavior: straight, sequential - 3 projectiles, 0.5 s apart, re-aimed between shots, never overlapping.
- Collision: projectile bodies (3 slash projectiles).
- Dodge read: Three slash projectiles come one at a time, 0.5 s apart - dodge each one; they never overlap, so there is always a gap..

## Attack 4

he takes 3 shurikens and throws them towards the player in an icecream cone formation linearly with the point to the boss

- Asset: RONIN_A04. Class: PROJECTILE.
- Telegraph: YES, type CONE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws 3 shurikens.
- Projectile behavior: fan - 3 shurikens in an ice-cream cone (point toward the boss).
- Collision: projectile bodies (3 shurikens).
- Dodge read: Three shurikens fan toward you - step out of the cone spread..

## Signature Attack 1

omnislash - where he does 3 iajutusu horizon cuts chianed in a row with 1 s rest between each horizon cut

- Asset: RONIN_A05. Class: MELEE_COLLISION.
- Telegraph: YES, type CONE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - melee (3 iaijutsu horizon cuts chained, 1 s rest between each).
- Projectile behavior: N/A - melee (3 chained cuts).
- Collision: weapon arc (sword cuts x3).
- Dodge read: Three horizon cuts in a row with 1 s rests - dodge each cut, then punish during the 1 s rest..

## Signature Attack 2

he throws three somewhat small circles on the floor that are clearly 3 -4 s telegraphed with the wow thing and then spikes are thrown in the area and if you walk there for 4 s you get slowed and slight dmg

- Asset: RONIN_A06. Class: AOE_FIELD.
- Telegraph: YES, type MULTI (3 circles), duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (3 small circles thrown on the floor).
- Projectile behavior: N/A - AoE (spikes thrown in the circles; standing there 4 s = slow + slight damage).
- Collision: floor zones (3 spike circles).
- Dodge read: Three small circles are marked for 3-4 s - step out of them; standing inside for 4 s slows you and deals damage..

## OHK Attack

telegraph is he takes a while to pull out his bow and shoots one arrow at a player fast but long telegraph 5-6 and range is mid

- Asset: RONIN_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - pulls out a bow, shoots one arrow.
- Projectile behavior: straight, fast (OHK), mid range.
- Collision: projectile body (arrow, OHK).
- Dodge read: Long telegraph of 5-6 s while he draws the bow - step off the line before the arrow fires; the arrow itself is fast..


# Conductor (conductor) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

channels and chants a song musical notes float out maybe 4/4 bar iwth that and 4 notes and counting on the time signature is what comes out and its the timing of it to so 4 notes 1 s each note and it comes outlike a winding sound chain then the notes float free with the time signature and they do a sine wave precalculated of course off into the distance for a short range like floating music

- Asset: CONDUCTOR_A01. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss - musical notes float out (channelled song).
- Projectile behavior: sine wave - 4 notes, 1 s each, float out in a winding sine wave, short range.
- Collision: projectile bodies (musical notes).
- Dodge read: Notes float out in a sine wave - watch the wave path, not a straight line; step out of the wave..

## Attack 2

channels for 4 s but4/4 but this time half notes so 8 notes faster and this time it zigzags like angular parobolas

- Asset: CONDUCTOR_A02. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss - 8 half notes channelled out.
- Projectile behavior: zigzag - 8 notes, faster, angular parabolas.
- Collision: projectile bodies (8 half notes).
- Dodge read: Notes zigzag toward you - watch the zigzag, not a straight line..

## Attack 3

a single two not that comes at you chinaed together

- Asset: CONDUCTOR_A03. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss - a single two-note chained together.
- Projectile behavior: straight (two notes chained as one object).
- Collision: projectile body (two-note chain).
- Dodge read: A chained pair of notes comes at you - step sideways out of their line..

## Attack 4

single round of blast where he channels and sends a howl where anyone around gets knocked back and gets a sligh dmg

- Asset: CONDUCTOR_A04. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (howl blasts everyone around him).
- Projectile behavior: N/A - AoE (single radial blast; knockback + slight damage).
- Collision: floor zone (radial blast around boss).
- Dodge read: A howl blasts everyone around him - get out of the circle before it fires; it knocks you back if it hits..

## Signature Attack 1

takes out a chinese lay down guitar and throws the notes at you like 16 bars channels and rapid fires bars in random order but 4/4 time signature x 4 so 4 bars and mix of half ntoes full notes each to equal 16 beats but only using half and  full notes and .5 s and 1 s apart accordinly

- Asset: CONDUCTOR_A05. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss - throws notes from a lay-down guitar, rapid fire.
- Projectile behavior: straight, rapid fire - 16 beats in random order (4 bars of 4/4, half and full notes, 0.5 s and 1 s apart).
- Collision: projectile bodies (note bars).
- Dodge read: Note bars rapid-fire in random order - keep moving; the pattern is random, so there is no fixed safe spot..

## Signature Attack 2

takes out drums and beats on them and circles on the ground become unstable and slows and dmg over time for 5 s if you stand in the telegrpahed circle

- Asset: CONDUCTOR_A06. Class: AOE_FIELD.
- Telegraph: YES, type MULTI, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (drum beats make circles on the ground unstable).
- Projectile behavior: N/A - AoE (standing in a telegraphed circle = slow + damage over time, 5 s).
- Collision: floor zones (drum circles).
- Dodge read: Circles on the ground become unstable - step out of any marked circle; standing in one slows you and deals damage over 5 s..

## OHK Attack

takes his baton out and chucks it at you long distance its a slow baton small and it flips in the air so its easy to dodge

- Asset: CONDUCTOR_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - chucks his baton.
- Projectile behavior: straight, slow - baton flips in the air, long distance, easy to dodge.
- Collision: projectile body (baton).
- Dodge read: The baton is slow and flips as it flies - step sideways; its slowness is the point..


# Honey Bear (honey_bear) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

kinda like the ursa from monster hunter slow luimber forward with fury swipes easy roll dodge

- Asset: HONEY_BEAR_A01. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (slow lumber forward with fury swipes).
- Projectile behavior: N/A - melee (forward lumber + swipe).
- Collision: boss body + weapon arc (swipes).
- Dodge read: He lumbers forward swiping - roll or step sideways out of his path; he is slow, so the dodge is easy..

## Attack 2

takes out a pot of hunny theres a linear telegraphj and circle where he rolls a jar of honey and if you get hit you get knockback or dmgd

- Asset: HONEY_BEAR_A02. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - rolls a jar of honey.
- Projectile behavior: ground roll - jar rolls linearly toward the player.
- Collision: projectile body (rolling honey jar).
- Dodge read: A jar rolls at you along a line - step sideways; getting hit knocks you back or damages you..

## Attack 3

takes his spoon and swipes at you one time and if you get hit you get slowed

- Asset: HONEY_BEAR_A03. Class: MELEE_COLLISION.
- Telegraph: YES, type CONE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (spoon swipe, one time).
- Projectile behavior: N/A - melee (single swipe; hit = slowed).
- Collision: weapon arc (spoon).
- Dodge read: He swipes once with his spoon - step out of the swipe arc; getting hit slows you..

## Attack 4

takes his spoon and throws a glob of honey at you if you get hit you get slowed and a bee smaller vespa comes at a linear line and charges you but theres telegraph so its easy to dodge

- Asset: HONEY_BEAR_A04. Class: PROJECTILE+SUMMON.
- Telegraph: YES, type MULTI (LINE + LINE), duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws a glob of honey; a bee is summoned and charges.
- Projectile behavior: straight (honey glob) + straight charge (summoned bee, linear).
- Collision: projectile body (honey glob) + summoned unit (bee).
- Dodge read: A honey glob is thrown at you, then a bee charges in a straight line - dodge the glob, then dodge the bee line; both are telegraphed..

## Signature Attack 1

takes out a pot of honey but raises above his head and throws it at you if you get hit slowed and dmgd if it hits the ground an aoe becomes slow but if you walk in or get hit a swarm of bees come out and charge you for collision dmg telegraphed easy to dodge

- Asset: HONEY_BEAR_A05. Class: PROJECTILE+SUMMON.
- Telegraph: YES, type MULTI (LINE + CIRCLE), duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - throws a honey pot at the player.
- Projectile behavior: lobbed arc (pot) + stationary field (AoE slow on landing) + summoned bees charge on contact.
- Collision: projectile body (pot) + floor zone (honey AoE) + summoned units (bees).
- Dodge read: A pot is thrown at you - dodge the pot; if it lands, a slow AoE forms and bees swarm out and charge, so leave the AoE..

## Signature Attack 2

tummy drum rubs and drums his stomach creating a shockwave that damages an aoe around him like a sound wave ring

- Asset: HONEY_BEAR_A06. Class: AOE_FIELD.
- Telegraph: YES, type RING, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (tummy drum creates a shockwave ring around him).
- Projectile behavior: N/A - AoE (expanding sound-wave ring).
- Collision: expanding ring (shockwave).
- Dodge read: He drums his stomach and a shockwave ring expands outward - move away from him before the ring reaches you..

## OHK Attack

he takes a letter out of his pocket signed to christopher robin and throws it at you somewhat fast somwhat mid range but long telegraph easy to dodge

- Asset: HONEY_BEAR_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - throws a letter signed to Christopher Robin.
- Projectile behavior: straight, somewhat fast, mid range.
- Collision: projectile body (letter).
- Dodge read: A letter is thrown at you - step sideways; it is somewhat fast but the telegraph is long..


# Queen Vespa (vespa) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

she summons three bees that get sent at the player in a slow swirling formation kinda like a unrolled slinky and someone long range and if the bees hit then collision dmg

- Asset: VESPA_A01. Class: SUMMON.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss - summons 3 bees that fly at the player.
- Projectile behavior: swirling - 3 bees travel in a slow swirling formation like an unrolled slinky, long range.
- Collision: summoned units (3 bees; collision damage on hit).
- Dodge read: Three bees come at you in a slow swirling slinky - watch the swirl, not a straight line; step out of the swirl path..

## Attack 2

she takes out her stinger and lunges at the player

- Asset: VESPA_A02. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (stinger lunge).
- Projectile behavior: N/A - melee (lunge with the stinger).
- Collision: boss body + weapon (stinger).
- Dodge read: She lunges with her stinger - step sideways out of the lunge line..

## Attack 3

she takes out her stinger and shoots it at the player not homing linear line somewhat fast somewhat long range

- Asset: VESPA_A03. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss stinger - shoots her stinger at the player.
- Projectile behavior: straight, NOT homing, somewhat fast, long range.
- Collision: projectile body (stinger).
- Dodge read: The stinger flies straight at you - step sideways; it does NOT home, so a sideways step is enough..

## Attack 4

she summons three bees that hover to the side then shoot linearly at the player

- Asset: VESPA_A04. Class: SUMMON.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss - summons 3 bees that hover to the side, then shoot linearly.
- Projectile behavior: straight - bees stage to the side, then shoot linearly at the player.
- Collision: summoned units (3 bees; collision damage on hit).
- Dodge read: Three bees hover to the side, then shoot at you in straight lines - watch where they stage, then step out of their lines..

## Signature Attack 1

she summons worker bees who with her at the same time shoot their stinger at the player

- Asset: VESPA_A05. Class: SUMMON+PROJECTILE.
- Telegraph: YES, type LINE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss + worker bees - she summons worker bees who shoot their stingers with her.
- Projectile behavior: straight - multiple stingers fired at once (hers + the workers).
- Collision: projectile bodies (stingers) + summoned units (worker bees).
- Dodge read: She and her worker bees shoot stingers at you at the same time - step sideways out of the volley..

## Signature Attack 2

she does a triple lung strike with her stinger in a straight line three times

- Asset: VESPA_A06. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - melee (triple lunging stinger, straight line, three times).
- Projectile behavior: N/A - melee (3 lunges in a straight line).
- Collision: boss body + weapon (stinger, x3 lunges).
- Dodge read: She lunges three times in a straight line - step sideways after each lunge; the line is the same each time..

## OHK Attack

a red stinger comes out seh charges it telegraphs with a linear line dodge easy

- Asset: VESPA_A07. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - melee (red stinger comes out, charged, linear telegraph).
- Projectile behavior: N/A - melee (charged stinger thrust; OHK).
- Collision: boss body + weapon (red stinger).
- Dodge read: A red stinger charges up on a linear line - step off the line before it thrusts..


# King Wobble (wobble) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

he runs at you with his hammer and swipes

- Asset: WOBBLE_A01. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (runs at you, hammer swipe).
- Projectile behavior: N/A - melee (run-in swipe).
- Collision: boss body + weapon arc (hammer).
- Dodge read: He runs at you and swipes with his hammer - step sideways out of his run line..

## Attack 2

he runs at you then spins with the hammer like whirlwind barbarian

- Asset: WOBBLE_A02. Class: MELEE_COLLISION.
- Telegraph: YES, type RING, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (runs at you, spins with the hammer).
- Projectile behavior: N/A - melee (whirlwind spin; hammer sweeps a circle).
- Collision: weapon arc (hammer, 360 spin).
- Dodge read: He runs at you then spins with his hammer - stay outside the spin circle..

## Attack 3

he takes his hammer and throws it at you the runs at it and if you get hit by hammer or hitb y him runnin to grab the hammer you get damaged

- Asset: WOBBLE_A03. Class: PROJECTILE+MELEE.
- Telegraph: YES, type MULTI (LINE + LINE), duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws his hammer, then runs at it.
- Projectile behavior: straight (thrown hammer) + straight run (boss body).
- Collision: projectile body (hammer) + boss body (run).
- Dodge read: He throws his hammer at you, then runs at it - dodge the hammer line, then dodge his run line; both can hit you..

## Attack 4

he smacks the floor with the hammer and an aoe around him gets knocked back and damaged

- Asset: WOBBLE_A04. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (hammer smack on the floor; AoE around him).
- Projectile behavior: N/A - AoE (knockback + damage in the circle around him).
- Collision: floor zone (smack AoE).
- Dodge read: He smacks the floor - the AoE around him knocks you back and damages you, so step out of the circle..

## Signature Attack 1

he takes a purple black tomatoe and throws it at you if you get hit you lose lif but it stays as a joke drop item that dmgs if you pick it up

- Asset: WOBBLE_A05. Class: PROJECTILE.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - throws a purple-black tomato.
- Projectile behavior: lobbed arc - tomato thrown at the player; if it misses it stays as a joke drop item that damages on pickup.
- Collision: projectile body (tomato) + pickup hazard (dropped tomato).
- Dodge read: A tomato is thrown at you - step sideways; if it lands, do not pick it up, it damages you..

## Signature Attack 2

he takes his hammer and smacks the ground 3 timex 1 .5 s between each time and 2 circles  so 6 appear around the boss somewhat big circles and it slows ppl and dmgs them if theyre in it so 6 circles but duration of each is 1.5 s so they dissapear quite fast

- Asset: WOBBLE_A06. Class: AOE_FIELD.
- Telegraph: YES, type MULTI (6 circles), duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (hammer smacks the ground 3 times; 2 circles per slam).
- Projectile behavior: N/A - AoE (6 circles, 1.5 s each; slow + damage inside).
- Collision: floor zones (6 circles).
- Dodge read: He smacks the ground 3 times and 6 circles appear around him - step out of every circle; each lasts only 1.5 s..

## OHK Attack

he takes a purple tomatoe trhows it up and hits it with his hammer towards you and if youget hit you get killed fast but medium range long windup with telegraph easy to dodge

- Asset: WOBBLE_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand + hammer - tomato tossed up, then batted with the hammer toward the player.
- Projectile behavior: straight (batted tomato, OHK), medium range.
- Collision: projectile body (tomato, OHK).
- Dodge read: He tosses a tomato up and bats it at you - step sideways; it kills on hit, but the windup is long and the telegraph is clear..


# Librarian (librarian) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

he takes out a book and opens it pages come out and shoot at you

- Asset: LIBRARIAN_A01. Class: PROJECTILE.
- Telegraph: YES, type CONE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - opens a book; pages shoot out.
- Projectile behavior: fan - pages shoot out toward the player.
- Collision: projectile bodies (pages).
- Dodge read: Pages shoot out from an open book - step out of the pages spread..

## Attack 2

he throws a book at you at end of range it opens up and white pages come out and go linearly in 360 spaced between so 8 pages and the shoot out in a small range

- Asset: LIBRARIAN_A02. Class: PROJECTILE.
- Telegraph: YES, type RING, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws a book; at end range it opens.
- Projectile behavior: straight (book), then ring burst - 8 pages fly out in a 360, spaced evenly, small range.
- Collision: projectile body (book) + projectile bodies (8 pages).
- Dodge read: A book flies at you, then opens and 8 pages burst out in all directions - dodge the book, then step out of the ring radius..

## Attack 3

he throws a book at you but this time the pages that open up are blue and this time the shoot8 pages come out and do a spiral motion in a 360 around him instead of linearly and when hit they slow and damage

- Asset: LIBRARIAN_A03. Class: PROJECTILE.
- Telegraph: YES, type RING, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws a book; pages open blue and spiral.
- Projectile behavior: spiral - 8 pages spiral out in a 360 around him; hit = slow + damage.
- Collision: projectile bodies (8 blue pages, spiral).
- Dodge read: A book opens and blue pages spiral out in a circle - stay out of the spiral path; getting hit slows you..

## Attack 4

he marks a aoe on the ground takes a bunch of books out and throws it at that aoe 6 books .5 s a book throw?

- Asset: LIBRARIAN_A04. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (marks an area, throws 6 books into it).
- Projectile behavior: N/A - AoE (6 books thrown into the marked area, ~0.5 s a book).
- Collision: floor zone (book bombardment area).
- Dodge read: An area is marked on the ground and 6 books rain into it - step out of the marked area..

## Signature Attack 1

he says shhh quiet and a large aoe ont heg round can only use dropskills no signature spells or autoattack weapons work in the silenced aoe

- Asset: LIBRARIAN_A05. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (silence field: 'shhh, quiet').
- Projectile behavior: N/A - AoE (large area; inside it, drop skills, signature spells, and autoattack weapons do not work).
- Collision: floor zone (silence field; no damage).
- Dodge read: A large circle is marked and silenced - step out of the circle to use your skills, or fight inside it without them..

## Signature Attack 2

hte takes a big book out l unges at the player and swipes at them with the book

- Asset: LIBRARIAN_A06. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - melee (lunges with a big book, swipes).
- Projectile behavior: N/A - melee (lunge + book swipe).
- Collision: boss body + weapon (big book).
- Dodge read: He lunges at you and swipes with a big book - step sideways out of the lunge line..

## OHK Attack

takes out a library card says your late and throws it at the player long range long telegraph fast but small hitbox so its easy to dodge

- Asset: LIBRARIAN_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - throws a library card.
- Projectile behavior: straight, fast (OHK), long range, small hitbox.
- Collision: projectile body (library card, OHK).
- Dodge read: A library card flies at you - step sideways; it is fast and long-range, but the telegraph is long and the hitbox is small..


# Gargantua (gargantua) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

he takes a boulder and rolls it and it goes a long way and if it hits a wall it bounces and if you get hit you get knockbacked and dmdg

- Asset: GARGANTUA_A01. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - rolls a boulder.
- Projectile behavior: ground roll + bounce - boulder rolls a long way, bounces off walls.
- Collision: projectile body (rolling boulder).
- Dodge read: A boulder rolls at you and bounces off walls - step sideways; watch the bounce, the path changes after a wall hit..

## Attack 2

he takes a boulder a telegraph starts and he throws it at that area and the impact create more shards and it breaks apart and boucnes kinda like a scattershot thing but all ahve aoe telegraphs shatters 4 circleds around the impact dmg if you stand in the impact or if you get hit by rock or shards

- Asset: GARGANTUA_A02. Class: PROJECTILE+AOE_FIELD.
- Telegraph: YES, type MULTI (LINE + 4 circles), duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws a boulder at a telegraphed area.
- Projectile behavior: lobbed arc (boulder) + shatter - impact breaks the boulder into shards, 4 circles around the impact.
- Collision: projectile body (boulder) + floor zones (4 shatter circles).
- Dodge read: A boulder is thrown at a marked area - step out of the impact circle and the 4 shatter circles around it..

## Attack 3

he winds up his fist like falcon punch and tries to punch you

- Asset: GARGANTUA_A03. Class: MELEE_COLLISION.
- Telegraph: YES, type CONE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (winds up his fist, falcon punch).
- Projectile behavior: N/A - melee (single punch).
- Collision: weapon arc (fist).
- Dodge read: He winds up his fist like a falcon punch - step out of the punch arc; the windup is the read..

## Attack 4

winds up liek falcon kick and tries to kick you

- Asset: GARGANTUA_A04. Class: MELEE_COLLISION.
- Telegraph: YES, type CONE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (winds up, falcon kick).
- Projectile behavior: N/A - melee (single kick).
- Collision: weapon arc (foot).
- Dodge read: He winds up for a falcon kick - step out of the kick arc..

## Signature Attack 1

HE DIVES AT YOU if he grabs you he turns ou around 360 twice and throws you you get dmgd on hit

- Asset: GARGANTUA_A05. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - melee (dives at you, grabs you).
- Projectile behavior: N/A - melee (dive + grab; if grabbed, spins you 360 twice and throws you; damage on hit).
- Collision: boss body (dive + grab).
- Dodge read: He dives at you - step sideways out of the dive line; if he grabs you he spins you twice and throws you..

## Signature Attack 2

he gets larger for 6 seconds slower but swings around his hands like a big titan easy to dodge

- Asset: GARGANTUA_A06. Class: SELF_BUFF+MELEE.
- Telegraph: NO, type NONE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - self-buff (grows larger for 6 s; swings his hands like a titan).
- Projectile behavior: N/A - self-buff (bigger, slower, swings around; easy to dodge).
- Collision: boss body (enlarged; hand swings during the buff).
- Dodge read: He gets larger for 6 s and swings his hands - stay out of his swing arcs; he is slower, so the dodges are easy..

## OHK Attack

takes a small baseball size rock winds his hands up l ike a pitcher and throws it at the player linear but not too far skips it on the ground to make it look cooler

- Asset: GARGANTUA_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - winds up like a pitcher, throws a baseball-size rock.
- Projectile behavior: straight, skips on the ground (bounces along the floor), not too far.
- Collision: projectile body (rock, skipping).
- Dodge read: A rock is pitched at you and skips along the ground - step sideways; it does not travel far..


# Dreadnought (dreadnought) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

particle gun like samus small blue plasma orb

- Asset: DREADNOUGHT_A01. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: particle gun - small blue plasma orb fired from the gun.
- Projectile behavior: straight (small blue plasma orb).
- Collision: projectile body (plasma orb).
- Dodge read: A small blue plasma orb flies at you - step sideways..

## Attack 2

stores blue energy in plasma orb like 4 s channel then fire sa big circle out for more dmg

- Asset: DREADNOUGHT_A02. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: particle gun - stores blue energy in a plasma orb, then fires a big circle out.
- Projectile behavior: straight (large circle orb, more damage).
- Collision: projectile body (large circle orb).
- Dodge read: He stores blue energy for 4 s, then fires a big circle at you - step sideways; the big orb is slower to dodge than the small one..

## Attack 3

particle gun charge red and shoots a red beam out thin like l azer

- Asset: DREADNOUGHT_A03. Class: CHANNEL.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: particle gun - charges red, shoots a thin red beam like a laser.
- Projectile behavior: N/A - channel (thin beam).
- Collision: beam body (thin red beam).
- Dodge read: A thin red beam fires in a straight line - step off the line; the beam is thin..

## Attack 4

particle gun charge up red more than smaller one a a thicker charge beam cannon 5 s charge?

- Asset: DREADNOUGHT_A04. Class: CHANNEL.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: particle gun - charges up red, more than the smaller one, thicker charge beam cannon.
- Projectile behavior: N/A - channel (thicker beam cannon; 5 s charge per Excel).
- Collision: beam body (thick red beam).
- Dodge read: He charges for 5 s, then a thicker beam fires - step off the line; the beam is thicker than A03, so the safe margin is smaller..

## Signature Attack 1

telegraphs 3 big circles on teh ground and fires big rockets into the area

- Asset: DREADNOUGHT_A05. Class: AOE_FIELD.
- Telegraph: YES, type MULTI (3 circles), duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (telegraphs 3 big circles, fires rockets into them).
- Projectile behavior: N/A - AoE (rockets impact the 3 circles).
- Collision: floor zones (3 rocket impact circles).
- Dodge read: Three big circles are marked on the ground - step out of all three before the rockets land..

## Signature Attack 2

shoots a missile that explodes and does kind of a clutter homing type action 4 missles

- Asset: DREADNOUGHT_A06. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss - shoots a missile that explodes into a cluster.
- Projectile behavior: homing cluster - missile explodes, 4 missiles home in a clutter pattern.
- Collision: projectile bodies (4 homing missiles).
- Dodge read: A missile explodes into 4 homing missiles - keep moving; homing missiles track, so a single sideways step is not enough..

## OHK Attack

he throws out a lil tiny mine that lays on the ground for 10 s if you walk over it you die in a big explosion

- Asset: DREADNOUGHT_A07. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - throws out a tiny mine that lays on the ground.
- Projectile behavior: N/A - AoE (mine sits 10 s; walking over it = death in a big explosion).
- Collision: floor zone (mine blast radius; OHK).
- Dodge read: A tiny mine sits on the ground for 10 s - do not walk over it; the blast kills you..


# Starweaver (starweaver) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

fires a shooting star with a trail that you can not walk through without getting damagd

- Asset: STARWEAVER_A01. Class: PROJECTILE+AOE_FIELD.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss - fires a shooting star.
- Projectile behavior: straight (shooting star) + lingering trail (cannot walk through the trail without damage).
- Collision: projectile body (star) + trail (damage line left behind).
- Dodge read: A shooting star flies past with a trail you cannot walk through - step out of the star line, and do not cross the trail after it passes..

## Attack 2

firest 5 stars that explode into 4 stars that shoot otu like fireworks

- Asset: STARWEAVER_A02. Class: PROJECTILE.
- Telegraph: YES, type RING, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss - fires 5 stars.
- Projectile behavior: burst - 5 stars explode into 4 stars each, shooting out like fireworks.
- Collision: projectile bodies (5 stars, then 20 firework stars).
- Dodge read: Five stars explode into fireworks - step out of the burst; the stars spread in all directions..

## Attack 3

creates a telegraph where a beam of light follows the telegraph and if your in teh beam of light when it goes over the telegraph you get dmgd

- Asset: STARWEAVER_A03. Class: CHANNEL.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - channel (beam of light follows a telegraph).
- Projectile behavior: N/A - channel (beam sweeps along the telegraphed line; standing in the beam = damage).
- Collision: beam body (light beam on the telegraph line).
- Dodge read: A beam of light follows a marked line - step off the line before the beam passes over it..

## Attack 4

throws a bunch of stars into the map and some of the connect creating damage lines if you walk through them

- Asset: STARWEAVER_A04. Class: PROJECTILE+AOE_FIELD.
- Telegraph: YES, type MULTI, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss - throws a bunch of stars into the map.
- Projectile behavior: straight (thrown stars) + damage lines (some stars connect, creating lines you cannot walk through).
- Collision: projectile bodies (stars) + damage lines (connections between stars).
- Dodge read: Stars are thrown across the map and some connect into damage lines - do not walk through the lines between connected stars..

## Signature Attack 1

he creates a telegraph on the floor where he gets 3 stars to rotate around him and shoot a ray of sun beams around him rotating for 5 s

- Asset: STARWEAVER_A05. Class: CHANNEL.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss - 3 stars rotate around him and shoot sun beams.
- Projectile behavior: N/A - channel (3 stars orbit, shooting rotating sun beams for 5 s).
- Collision: beam bodies (rotating sun beams).
- Dodge read: Three stars orbit him shooting sun beams that rotate for 5 s - stay out of the beams sweep circle..

## Signature Attack 2

he creats a aoe circle where he can pull ppl in and slightly damage them

- Asset: STARWEAVER_A06. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (circle pulls people in, slight damage).
- Projectile behavior: N/A - AoE (pull + slight damage inside the circle).
- Collision: floor zone (pull circle).
- Dodge read: A circle pulls you in and slightly damages you - walk out of the circle against the pull..

## OHK Attack

he creates a star where you can see it supernova and if you get caught in teh blast you die but its a slow channel andthe explosion ring is slow and not that big

- Asset: STARWEAVER_A07. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (a star supernova: slow channel, slow explosion ring).
- Projectile behavior: N/A - AoE (explosion ring; caught in the blast = death; ring is slow and not that big).
- Collision: floor zone (supernova blast ring; OHK).
- Dodge read: A star goes supernova - the explosion ring is slow and not that big, so step out of the ring before it reaches you..


# Banana Queen (bananaking) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

takes a banan out and throws it at the palyer if it doesnt it it lands of the lfloor and if a plyer walks over it they slide for a few steps last 30 s on ground

- Asset: BANANAKING_A01. Class: PROJECTILE+AOE_FIELD.
- Telegraph: YES, type MULTI (LINE + CIRCLE), duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws a banana.
- Projectile behavior: straight (thrown banana) + stationary field (if it lands, it stays on the floor 30 s; walking over it = slide).
- Collision: projectile body (banana) + floor zone (slip hazard, 30 s).
- Dodge read: A banana is thrown at you - step sideways; if it lands, do not walk over it or you slide for a few steps..

## Attack 2

takes a bunch of bananas and throws it like a grenade and when it land a bunch of banans explode out in banana projectiles that damage the player if theyre in the aoe of the blast or the projectiles hit them

- Asset: BANANAKING_A02. Class: PROJECTILE+AOE_FIELD.
- Telegraph: YES, type MULTI (CIRCLE + LINE), duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws a bunch of bananas like a grenade.
- Projectile behavior: lobbed arc (grenade) + burst (bananas explode out as projectiles on landing).
- Collision: projectile bodies (banana grenade + banana projectiles) + floor zone (blast AoE).
- Dodge read: A grenade of bananas is thrown - step out of the blast circle; bananas explode out as projectiles, so dodge those too..

## Attack 3

she runs and lunges ind and swipes at you with her banana

- Asset: BANANAKING_A03. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (runs, lunges in, swipes with her banana).
- Projectile behavior: N/A - melee (lunge + swipe).
- Collision: boss body + weapon (banana swipe).
- Dodge read: She runs and lunges in to swipe with her banana - step sideways out of the lunge line..

## Attack 4

she eats a banana and gets the ability to move a little faster tiny bit and have banana peeels drop behind her 6cd for bananas and she looks a bit bigger

- Asset: BANANAKING_A04. Class: SELF_BUFF+AOE_FIELD.
- Telegraph: NO, type NONE, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - self-buff (eats a banana; moves a little faster; banana peels drop behind her; 6 s cooldown; looks a bit bigger).
- Projectile behavior: N/A - self-buff (speed up + peel trail hazard).
- Collision: boss body (buffed state) + floor zone (peel trail).
- Dodge read: She eats a banana and gets faster, dropping peels behind her - do not walk over the peels; her speed is the threat, not a strike..

## Signature Attack 1

she jumps up and down and banans fall in an aoe around her hitting pple like a meteor shower type thing

- Asset: BANANAKING_A05. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (jumps up and down; bananas fall in an AoE around her).
- Projectile behavior: N/A - AoE (banana meteor shower in a circle around her).
- Collision: floor zone (banana fall area).
- Dodge read: She jumps and bananas fall in an area around her - step out of the circle..

## Signature Attack 2

she grabs bunch of banans tragets 4- 5 small aoes around the map and chucks 3-4 banans at each aoe /5 between each banana

- Asset: BANANAKING_A06. Class: AOE_FIELD.
- Telegraph: YES, type MULTI (4-5 circles), duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (targets 4-5 small AoEs, chucks 3-4 bananas at each).
- Projectile behavior: N/A - AoE (bananas rain into each marked area, 0.5 s between bananas).
- Collision: floor zones (4-5 target circles).
- Dodge read: 4-5 small areas are marked and bananas rain into each - step out of every marked circle..

## OHK Attack

she takes her crown off and chucks it at the payer slow and the corwn flips long wind up and easy to dodge

- Asset: BANANAKING_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - takes her crown off and chucks it.
- Projectile behavior: straight, slow (crown flips in the air, long windup, easy to dodge).
- Collision: projectile body (crown).
- Dodge read: She chucks her crown at you - step sideways; it is slow and the windup is long..


# Time Oracle (oracle) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

throws gears that have kind of like the pipes from old windows wall paper attached to the gears where it blocks the way and knockback players that run against it

- Asset: ORACLE_A01. Class: PROJECTILE+AOE_FIELD.
- Telegraph: YES, type MULTI (LINE + ZONE_FILL), duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws gears with Windows-pipes attached.
- Projectile behavior: straight (thrown gears) + stationary field (gears block the way; running against them = knockback).
- Collision: projectile bodies (gears) + field (gear barriers).
- Dodge read: Gears are thrown at you and block the way - dodge the gears, then do not run into the barriers or you are knocked back..

## Attack 2

throws gears large ones that block palyer movent act as barriers and bounce ppl back

- Asset: ORACLE_A02. Class: PROJECTILE+AOE_FIELD.
- Telegraph: YES, type MULTI (LINE + ZONE_FILL), duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws large gears.
- Projectile behavior: straight (thrown gears) + stationary field (large gears block player movement, bounce people back).
- Collision: projectile bodies (large gears) + field (gear barriers).
- Dodge read: Large gears are thrown at you and block movement - dodge the gears, then do not run into the barriers or you bounce back..

## Attack 3

create an telegraphed aoe where player moves slower

- Asset: ORACLE_A03. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (telegraphed area where the player moves slower).
- Projectile behavior: N/A - AoE (slow field; no damage).
- Collision: floor zone (slow field).
- Dodge read: An area is marked and you move slower inside it - step out of the circle to move normally..

## Attack 4

has rotating gears around them that circle around him for 15 s can do other attacks while that hapens

- Asset: ORACLE_A04. Class: AOE_FIELD.
- Telegraph: YES, type RING, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (rotating gears circle around him for 15 s).
- Projectile behavior: N/A - AoE (orbiting gear ring; can do other attacks while it runs).
- Collision: floor zone (orbiting gear ring around the boss).
- Dodge read: Gears rotate around him for 15 s - stay out of the gear ring path; he can attack while the gears spin..

## Signature Attack 1

runs in with gears and tries to smack you with them

- Asset: ORACLE_A05. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - melee (runs in with gears, smacks you).
- Projectile behavior: N/A - melee (run-in smack with gears).
- Collision: boss body + weapon (gears).
- Dodge read: He runs in with gears to smack you - step sideways out of his run line..

## Signature Attack 2

summons a lilttle dragon that does a firebreath flamethrower invulnerable but doesnt move after moving for 5 s and staying still so its easy to dodge will have to design a sprite for it later

- Asset: ORACLE_A06. Class: SUMMON.
- Telegraph: YES, type CONE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss - summons a little dragon.
- Projectile behavior: stationary summon (dragon does not move after moving for 5 s; firebreath flamethrower; invulnerable).
- Collision: summoned unit (dragon) + stream cone (firebreath).
- Dodge read: A little dragon is summoned and breathes fire - stay out of the firebreath cone; the dragon does not move after 5 s, so the cone is fixed..

## OHK Attack

a clock appears on the floor and then the two hands in black one long one short starting at any time and both do one full circle 36 in a slow way if the player gets hit by the black long or short pointers they instantly die

- Asset: ORACLE_A07. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (a clock appears on the floor; two hands sweep one full circle).
- Projectile behavior: N/A - AoE (clock hands sweep slowly; touching a hand = instant death).
- Collision: floor zone (clock face; sweeping hands are the danger).
- Dodge read: A clock appears and its hands sweep a full circle - stay out of the hands path; touching a hand kills you instantly..


# Sugar Plum Witch (sugarwitch) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

takes a nut and chucks it at the player

- Asset: SUGARWITCH_A01. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - chucks a nut.
- Projectile behavior: straight (nut thrown).
- Collision: projectile body (nut).
- Dodge read: A nut is chucked at you - step sideways..

## Attack 2

throws a large bag of sweets that breaks open and 8-10 candys come out and spiral around

- Asset: SUGARWITCH_A02. Class: PROJECTILE.
- Telegraph: YES, type RING, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws a large bag of sweets that breaks open.
- Projectile behavior: spiral - 8-10 candies come out and spiral around.
- Collision: projectile bodies (8-10 candies, spiral).
- Dodge read: A bag of sweets breaks open and 8-10 candies spiral out - stay out of the spiral path..

## Attack 3

creates a giant candy cane point and channels it ast it gets bigger then sends it out at max size at palyer linear medium range

- Asset: SUGARWITCH_A03. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - creates a giant candy cane point, channels it as it grows, sends it out.
- Projectile behavior: straight (candy cane lance, linear, medium range).
- Collision: projectile body (candy cane lance).
- Dodge read: A giant candy cane grows, then is sent at you in a straight line - step sideways; the growing cane is the telegraph..

## Attack 4

uses magic wand to run in lunge and swipe with her wand

- Asset: SUGARWITCH_A04. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (runs in, lunges, swipes with her wand).
- Projectile behavior: N/A - melee (lunge + wand swipe).
- Collision: boss body + weapon (wand).
- Dodge read: She runs in and lunges with her wand - step sideways out of the lunge line..

## Signature Attack 1

create 3 nutcrackers who come out AND CHUCK NUTS AT THE PLAYER

- Asset: SUGARWITCH_A05. Class: SUMMON.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss - creates 3 nutcrackers.
- Projectile behavior: stationary summons (3 nutcrackers chuck nuts at the player).
- Collision: summoned units (3 nutcrackers) + projectile bodies (nuts they throw).
- Dodge read: Three nutcrackers appear and chuck nuts at you - dodge the nuts; the nutcrackers are the shooters..

## Signature Attack 2

CREATES  a ring of sweet sugar dust around her that slows ppl last 6 s around her

- Asset: SUGARWITCH_A06. Class: AOE_FIELD.
- Telegraph: YES, type RING, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (ring of sweet sugar dust around her).
- Projectile behavior: N/A - AoE (ring slows people inside; lasts 6 s).
- Collision: floor zone (sugar dust ring).
- Dodge read: A ring of sugar dust forms around her - do not stand in the ring or you are slowed; it lasts 6 s..

## OHK Attack

takes a gobstopper and throws it at the player it starts small then rolls and gets bigger ez to dodge cause its slow

- Asset: SUGARWITCH_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - throws a gobstopper.
- Projectile behavior: ground roll - gobstopper starts small, rolls, gets bigger; slow, easy to dodge.
- Collision: projectile body (rolling gobstopper, growing).
- Dodge read: A gobstopper is thrown and rolls toward you, getting bigger - step sideways; it is slow..


# Thorn Elemental Djinn (thornregent) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

curls his oaken arm branch and shoots out like inspector gadget punch

- Asset: THORNREGENT_A01. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (oaken arm curls, then shoots out like an Inspector Gadget punch).
- Projectile behavior: N/A - melee (extending arm punch).
- Collision: weapon (extending oaken arm).
- Dodge read: His oaken arm shoots out at you like a punch - step sideways out of the arm line..

## Attack 2

curls his oaken arm branc vines grow and it shoots out at the player telegraphed of course if caught grabs palyer and brings him in close

- Asset: THORNREGENT_A02. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (oaken arm vines grow and shoot out at the player).
- Projectile behavior: N/A - melee (extending vine grab; if caught, pulls the player in close).
- Collision: weapon (vines; grab on contact).
- Dodge read: Vines shoot out at you - step sideways out of the vine line; if caught, you are pulled in close..

## Attack 3

6 small aoe circles around in a range around the thorn elemental and spikes of roots from the gorund sho ot up

- Asset: THORNREGENT_A03. Class: AOE_FIELD.
- Telegraph: YES, type MULTI (6 circles), duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (6 small circles in a range around him; root spikes shoot up).
- Projectile behavior: N/A - AoE (root spikes erupt from the 6 circles).
- Collision: floor zones (6 root-spike circles).
- Dodge read: Six small circles appear around him and root spikes shoot up - step out of every circle..

## Attack 4

creates thorn bramble maze slightly big aoe but all it does is a small ez maze that blocks ppl but has at least 3 escapes

- Asset: THORNREGENT_A04. Class: AOE_FIELD.
- Telegraph: YES, type ZONE_FILL, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (thorn bramble maze, slightly big area).
- Projectile behavior: N/A - AoE (maze blocks movement; at least 3 escapes; no damage stated).
- Collision: floor zone (maze walls; blocks movement).
- Dodge read: A thorn maze forms around you with at least 3 escapes - find an escape gap; the walls block you but do not damage you..

## Signature Attack 1

curls his oaken arms shoots it out then turns ina 360 like aweed wacker telegraphed but cool to see easy to dodge

- Asset: THORNREGENT_A05. Class: MELEE_COLLISION.
- Telegraph: YES, type RING, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - melee (oaken arm shoots out, then turns 360 like a weed wacker).
- Projectile behavior: N/A - melee (360 spin with extended arm).
- Collision: weapon arc (extended arm, 360 sweep).
- Dodge read: His arm shoots out and he spins 360 like a weed wacker - stay outside the spin circle..

## Signature Attack 2

takes a big seed throws it into the ground aoe attack 4s and then at end of 4 s roots spawn to slow ppl down while in aoe

- Asset: THORNREGENT_A06. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss hand - throws a big seed into the ground.
- Projectile behavior: N/A - AoE (4 s delay, then roots spawn and slow people in the area).
- Collision: floor zone (root area; slow).
- Dodge read: A seed is thrown into the ground - after 4 s roots spawn and slow you, so step out of the circle before then..

## OHK Attack

creates a spike in front of him and fires it in a straight line long charge up mid range but telegraphed ez to dodge

- Asset: THORNREGENT_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss - creates a spike in front of him, fires it in a straight line.
- Projectile behavior: straight (spike, long charge-up, mid range).
- Collision: projectile body (spike).
- Dodge read: A spike is created in front of him and fired in a straight line - step sideways; the charge-up is long..


# Leviathan (leviathan) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

summons an orb of water and a stream emerges to try and hit you if hit you get dmgd and knockbacked

- Asset: LEVIATHAN_A01. Class: CHANNEL.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss - summons an orb of water, a stream emerges from it.
- Projectile behavior: N/A - channel (water stream tries to hit you; hit = damage + knockback).
- Collision: stream (water).
- Dodge read: A water orb forms and a stream emerges toward you - step out of the stream line..

## Attack 2

he summons three circles of water and tentacles come out and attack around them like indie jones whip

- Asset: LEVIATHAN_A02. Class: AOE_FIELD.
- Telegraph: YES, type MULTI (3 circles), duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (3 circles of water summoned; tentacles attack around them).
- Projectile behavior: N/A - AoE (tentacles attack around the 3 circles).
- Collision: floor zones (3 water circles + tentacles).
- Dodge read: Three water circles appear and tentacles attack around them - step out of every circle..

## Attack 3

he swings his anchor and little aoe around him is damaged by ring of water  a wave which knockback and damages

- Asset: LEVIATHAN_A03. Class: AOE_FIELD.
- Telegraph: YES, type RING, duration 75 (Heavy default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - AoE (anchor swing creates a ring of water around him).
- Projectile behavior: N/A - AoE (water wave ring; knockback + damage).
- Collision: expanding ring (water wave).
- Dodge read: He swings his anchor and a ring of water spreads around him - move away from him before the ring reaches you..

## Attack 4

the more health he loses the bigger he gets the slower he is the more dmg he gets slower as in move slower

- Asset: LEVIATHAN_A04. Class: SELF_BUFF.
- Telegraph: NO, type NONE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - self-buff (passive: the more health he loses, the bigger, slower, and more damaging he gets).
- Projectile behavior: N/A - self-buff (persistent scaling with health loss).
- Collision: boss body (enlarged; slower movement, higher damage).
- Dodge read: As he loses health he gets bigger and slower but hits harder - his size is the read; there is no strike to dodge, only a stronger boss..

## Signature Attack 1

he diives into the terrain only fin showing and he goes around for 10s like a shark but straight line attacks so its somewhat easy to doge you get hit collision damage and he comes out of the ground for a different attack

- Asset: LEVIATHAN_A05. Class: MELEE_COLLISION.
- Telegraph: YES, type BODY_GLOW, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - melee (dives into the terrain; only his fin shows).
- Projectile behavior: N/A - melee (swims around 10 s in straight lines; collision damage on contact; comes out for a different attack).
- Collision: boss body (submerged; fin is the visible marker).
- Dodge read: He dives under and only his fin shows for 10 s - track the fin; he moves in straight lines, so step out of the fin path..

## Signature Attack 2

he summons a circle that chases you around after it stops 3 s a shark comes out to bite at the end you get hurt if you stand in the animation of it

- Asset: LEVIATHAN_A06. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (a circle chases the player; after it stops, 3 s later a shark bites).
- Projectile behavior: N/A - AoE (chasing circle, then shark bite at the end).
- Collision: floor zone (chasing circle + shark bite).
- Dodge read: A circle chases you around - keep moving; when it stops you have 3 s before the shark bites, so step out of the circle..

## OHK Attack

he sommons a pool of water dives into it the pool is the telegraph circle aoe auto follows player stops for 4 s so player has time to dodge and he jumps out like jaws

- Asset: LEVIATHAN_A07. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (summons a pool of water, dives into it).
- Projectile behavior: N/A - AoE (pool auto-follows the player, stops 4 s, then he jumps out like Jaws).
- Collision: floor zone (pool circle + jump-out).
- Dodge read: A pool of water follows you, then stops for 4 s - step out of the pool before he jumps out like Jaws..


# Indie Jones (indie) — 6/7 attacks

Master workbook: NOT PRESENT YET. These attacks exist only in Spreadsheet 6 and still need to be merged into the master workbook.

## Attack 1

raises the whip it curls and then a small aoe in a long range around her kind of like saturn rings where this small aoe can hit so it onlky hits that small ao

## Attack 2

raises whip curls but this time when wips it out its a lil slower and if it hits the player it pulls them in the whip is red this time

## Attack 3

if the whip is purple it makes a large circle aoe telegraph in front where the small aoe of whips come and hit for 4 s

## Attack 4

she channels and digs a hole if player walks in the hole they get dmgd and slowed it last for 30 s

## Signature Attack 1

she raises a jar of snakes and throws them at you its telegraphed with teh windup and the circle and you get dmdg when it impacts and when it shatters snakes come out and bite you for collision dmg

## Signature Attack 2

(NOT MADE YET — blank in Spreadsheet 6.)

## OHK Attack

long wind upo she takes out a gun channnels and fires show trajectory and telegraph fast and far but long wind up and easy telegraph easy to dodge linear shot


# Sora Gateguard (gatekeeper) — 7/7 attacks

Master workbook: present, 7/7 rows.

## Attack 1

key slide raises his keysword wings it and slides forward

- Asset: GATEKEEPER_A01. Class: MELEE_COLLISION.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (raises his keysword, slides forward).
- Projectile behavior: N/A - melee (forward slide with the keysword).
- Collision: boss body + weapon (keysword).
- Dodge read: He raises his keysword and slides forward - step sideways out of the slide line..

## Attack 2

takes his key out and throws it like a boomerang

- Asset: GATEKEEPER_A02. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - throws his key like a boomerang.
- Projectile behavior: boomerang - key flies out and returns.
- Collision: projectile body (key, out and back).
- Dodge read: His key flies out like a boomerang and comes back - dodge the line twice: once out, once back..

## Attack 3

takes his key out and shoots 3 energy particles out

- Asset: GATEKEEPER_A03. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 50 (Medium default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: boss hand - shoots 3 energy particles.
- Projectile behavior: straight - 3 particles fired (fan or line; exact spread NOT SPECIFIED IN EXCEL).
- Collision: projectile bodies (3 energy particles).
- Dodge read: Three energy particles are shot at you - step sideways out of their line..

## Attack 4

runs at player then does 4 chained keyattacks in a flurry

- Asset: GATEKEEPER_A04. Class: MELEE_COLLISION.
- Telegraph: YES, type CONE, duration 30 (Quick default by workbook Attack Class - NOT in Excel; confirm at integration).
- Projectile spawn: N/A - melee (runs at the player, then 4 chained key attacks in a flurry while staying still).
- Projectile behavior: N/A - melee (run-in + 4 chained key strikes, stationary).
- Collision: boss body + weapon (key, x4 strikes).
- Dodge read: He runs at you, then does 4 chained key attacks while staying still - step out of the flurry arc; he does not move during the flurry..

## Signature Attack 1

takes out his key turns red and a meteor tahts telegraphed is casted and if the player is in the aoe when ithe metoer impacts its dmg

- Asset: GATEKEEPER_A05. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (key turns red; a telegraphed meteor is cast).
- Projectile behavior: N/A - AoE (meteor impacts the marked area).
- Collision: floor zone (meteor impact circle).
- Dodge read: His key turns red and a meteor is telegraphed - step out of the marked circle before impact..

## Signature Attack 2

takes his key out creates a circle on the ground that has lightning sparks anyone who walks through gets dmgd by the sparks

- Asset: GATEKEEPER_A06. Class: AOE_FIELD.
- Telegraph: YES, type CIRCLE, duration 65 (Sig class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: N/A - AoE (circle on the ground with lightning sparks).
- Projectile behavior: N/A - AoE (walking through the circle = damage from the sparks).
- Collision: floor zone (spark circle).
- Dodge read: A circle with lightning sparks appears - do not walk through it or the sparks damage you..

## OHK Attack

sora opens up his chest to reveal a blach heart and it pulses before it hurtles towards the player somewhat fast but super telegraphed and its linear so easy to dodge

- Asset: GATEKEEPER_A07. Class: PROJECTILE.
- Telegraph: YES, type LINE, duration 105 (OHK class - BOSS_ATK_WINDUP_DUR, locked).
- Projectile spawn: boss chest - opens his chest to reveal a black heart; it pulses, then hurtles toward the player.
- Projectile behavior: straight, fast (OHK), linear.
- Collision: projectile body (black heart, OHK).
- Dodge read: His chest opens and a black heart pulses, then hurtles at you - step sideways; it is fast but super telegraphed and linear..


# Pip (pip) — 7/7 attacks

Master workbook: NOT PRESENT YET. These attacks exist only in Spreadsheet 6 and still need to be merged into the master workbook.

## Attack 1

little orbs orbit around pip 10 s which do colliosion damage and when chained to pop the orbs get bigger and now release projectiles orbs tha tmove linearly outwards

## Attack 2

pip charges in and tries to collision damage the player when chained they kinda rotate each other and swing each other in but connected to the chain

## Attack 3

the orbs now orbit farther away by 200px they explode after collision or after 10 s into smaller orbs that move linearly out

## Attack 4

mirror image - two fake images that do not move of pip are created die in one hit last 10 s  but does collision damage on player or saok the attack of the player providing defense for the boss

## Signature Attack 1

a chain connects with pop and they attack as a duo for 15 s they move faster

## Signature Attack 2

summon boss - summons a boss that the player has faced in the run mirror version last 6 s and dies after one hit

## OHK Attack

pulses birghtly for 5 s and releases a small aoe nova


# Pop (pop) — 7/7 attacks

Master workbook: NOT PRESENT YET. These attacks exist only in Spreadsheet 6 and still need to be merged into the master workbook.

## Attack 1

pop summons little orbs rotate around him 10 s does collision damage then when chained they explode into shards that release into the surroundings on collision or after 10s

## Attack 2

pop swings pip in like a ball on chain for collision damage

## Attack 3

hte orbs now orbit farther away by 75 when chained they explode after 10 s into smaller orbs that move linearly out

## Attack 4

mirror image - two fake images that do not move of pop are created last 10 s dies in 1 hit but does collision damage on player or saok the attack of the player providing defense for the boss

## Signature Attack 1

a chain connects with pop and they attack as a duo for 15s they share same cd for this attack they move faster together though

## Signature Attack 2

summon boss - summons a boss that the player has faced in the run can not be the sameone pip summons and this mirrored version last 6 s and tkaes one hit to die

## OHK Attack

pulses birghtly for 5 s and releases a small aoe nova


# NOT MADE YET

These bosses have no attacks in Spreadsheet 6 and no rows in the master workbook. Do not invent attacks for them. Kyle is thinking of them himself.

- Crystal Warden (crystalwarden): 0/7.
- Hollow Warden (hollowwarden): 0/7.
- Storm (storm): 0/7.
- Pork King (porkking): 0/7.

Indie Jones is listed above with 6/7: Signature Attack 2 is blank in Spreadsheet 6.