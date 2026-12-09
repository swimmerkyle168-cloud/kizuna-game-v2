KIZUNA — PROJECTILE PHYSICALITY LAW

How a projectile must look: like it was summoned or created physically, in a real-world scenario, stylistically themed the same as the boss that made it, so a viewer never questions it and it looks natural.

Read the handoff Part 3 (universal projection law) first. This file is the physicality half of that law: the part that makes a projectile read as a real thing, not a pasted-on graphic.

## The rule, in one sentence

A projectile is a piece of the boss's body, weapon, or element that has left the boss and is travelling through the world. It was made by the boss, out of the boss's material, at a place on the boss's body, and it follows a physical path until it hits something. If any part of that sentence is false, the viewer will feel it, even if they cannot say why.

## The six beats (every projectile, every time)

1. ORIGIN. The projectile is born at a named point on the boss's body: a hand, a mouth, a weapon tip, a socket. That point is measured per frame, not guessed. On the release frame, the projectile's first visible pixel touches the hand or the weapon. It never spawns from the character's center, and it never pops in beside the body. The research calls this the anchor test: freeze on the release frame and ask, is the spawn point exactly the hand or weapon tip in that frame? If it spawns from the character origin, it reads as pasted-on.
2. FORMATION. Before it leaves, the viewer sees it being made. It gathers, condenses, ignites, assembles, or is drawn. A fireball grows in the palm. A boulder is scooped from the ground. A stinger is extended. An ice shard freezes out of the air. This is the charge-up rule: charging is a glowing orb forming IN the hand, not the projectile sprite sitting there. The formation is the proof that the projectile is real: it did not appear, it was made.
3. MATERIAL. The projectile is made of the boss's material and element, and it looks like it. Moonhowl's boulders are stone and ice, because Moonhowl is a spectral ice wolf and her attack is a ground swipe that throws stone. Lina's fireballs are fire, because Lina is fire and her attack is a cast fireball. Vespa's stinger is a stinger, because Vespa is a wasp and her attack is a thrust. Wobble's tomatoes are tomatoes, because Wobble throws tomatoes. The projectile is the boss's stuff in flight. It is never a generic glow, and it is never another boss's material.
4. TRAVEL. The projectile follows a physical path that matches its material. A boulder is lobbed in an arc: it is heavy, it rises and falls, and it lands in a marked circle. A fireball flies straight: it is light and fast. A stinger thrusts in a line: it is sharp and direct. A homing projectile steers: it curves, and the viewer can see it turn. A spiral spins: it rotates as it flies. The travel has weight. A heavy thing is slow and arcs. A light thing is fast and straight. A sharp thing is direct. If a boulder flew straight and fast like a bullet, it would look wrong, because boulders do not do that.
5. CONTACT. When the projectile arrives, it does something physical that matches its material. A boulder lands and bursts into shards and dust. A fireball hits and bursts into flame. A stinger pierces and sticks. An ice shard shatters. The contact is the payoff of the material: the viewer sees what the thing is by what it does when it lands.
6. RESULT. After contact, the projectile leaves something or is gone for a reason. A fireball leaves a scorch or a burning patch. A boulder leaves shards and a crater. An ice shard leaves frost. A stinger leaves a wound. Nothing vanishes without a reason, and nothing lingers without a reason. The result is the last proof that the thing was real.

## The theming rule

The projectile, the boss, the element, and the attack name are one thing in four forms. Change one and the others must follow.

- The projectile matches the BODY. A wolf throws stone and ice, not laser beams. A penguin throws tomatoes and a mallet, not plasma. A wasp thrusts a stinger, not a sword. If the projectile does not match the body, the viewer asks what the body is for.
- The projectile matches the ELEMENT. Fire is warm orange, gold, and red, and it burns. Ice is pale blue and white, and it freezes and shatters. Lightning is bright yellow-white and violet, and it crackles. Void is dark navy and black with one cold bright edge, and it unmakes. Physical is the material itself: stone, wood, bone, steel. The element is the color, the material, and the contact, all at once.
- The projectile matches the ATTACK NAME. "Boulder Swipe" throws boulders. "NIGHT SPIRAL" spirals. "Hammer Throw" throws a hammer. "Tomato Finale" throws a tomato. If the name says one thing and the projectile shows another, the name is lying or the projectile is wrong.
- The projectile matches the TRAVEL. The Excel's PROJECTILE_BEHAVIOR column says how it moves: straight, arc, lobbed, homing, spiral, ring, fan. The travel in the sprite must be the travel in the Excel. A lobbed boulder arcs. A homing shard curves. A spiral spins. The Excel governs the motion, and the sprite shows it.

## The viewer test (run this on every projectile)

Freeze the attack at the release frame and ask five questions. All five must be yes.

1. Can you point to the exact spot on the body where the projectile was born?
2. Can you see it being made before it leaves (gather, condense, ignite, assemble, draw)?
3. Is it made of the same material and element as the boss?
4. Does it travel the way that material travels (heavy arcs, light flies straight, sharp thrusts, homing steers)?
5. When it lands, does it do what that material does (burst, shatter, burn, stick, splash)?

If any answer is no, the projectile is wrong. Fix the beat that failed, not the whole attack.

## What NOT to do

- Do not spawn a projectile from the character's center or from empty air. It must come from a hand, a mouth, a weapon tip, a socket.
- Do not let a projectile pop into existence beside the body. Its first visible frame must overlap the body or weapon (the research calls this hiding the newborn missile for its first frames, so it reads as emerging, not appearing).
- Do not use a generic glow as a projectile. A glow is an effect, not a thing. A projectile is a thing.
- Do not give a boss another boss's material. A wolf does not throw laser beams. A penguin does not throw plasma.
- Do not make a heavy thing fly fast and straight, or a light thing arc slowly. The travel must match the material.
- Do not teleport a projectile. If it moves from one place to another with no path, it is not a projectile, it is a mistake. (Moonhowl A04 circles to the player's back: the circling IS the telegraph, and the wolf must visibly circle, not teleport.)
- Do not draw the spell as a separate graphic that ignores the body. The attack must read with all effects disabled (the animation law). The body makes the projectile; the projectile does not replace the body.

## Where the attacks come from

The 7 attacks for each boss are in boss-attacks-list.md, copied verbatim from Spreadsheet 6 and checked against the master workbook. The Excel governs mechanics: ATTACK_CLASS, TELEGRAPH_*, PROJECTILE_SPAWN, PROJECTILE_BEHAVIOR, COLLISION_TYPE, DODGE_READ. Where the class label disagrees with the attack text, the text governs. Counts, sizes, and speeds not in the Excel are NOT SPECIFIED IN EXCEL and are never invented. The projectile's spawn, behavior, and collision in the sprite must be the Excel's spawn, behavior, and collision.
