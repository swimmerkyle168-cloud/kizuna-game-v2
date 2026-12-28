The first implementation targets

After the research, I would prioritize:

Happi: Fix skating, breathing, locomotion, clothing and equipment movement.
Ronin: Verify complete body/weapon animation and physical contact.
Citadel: Replace generic geometry with individually crafted modular assets.
Fireball: Demonstrate realistic combustion translated into expressive ASCII.
ASCII shader: Replace repetitive universal glyph treatment with material-aware mark-making.
Cinematics: Produce one complete directed scene using actual game assets.

These six targets would test the most important artistic and technical weaknesses before scaling improvements across the full game.

The key principle: The videos are not the deliverable. They're evidence used to make KIZUNA and Anvil2D better.
KIZUNA / ANVIL2D
P0 COMPLETE VIDEO FIDELITY & GAMEPLAY ART AUDIT

MODE:
RECOVER → WATCH → FRAME ANALYSIS
→ ART RESEARCH → KIZUNA COMPARISON
→ CODE AUDIT → REPAIR WORKLIST

USE EXISTING:
- Master Art Department Skill
- Video Reference Craft Skill
- Senior Developer Skill
- Canonical Universe Art Bible
- CMP Worklist and Checkpoints

CREATOR DIRECTIVE:

I uploaded additional reference videos
to our GitHub repository.

FIND AND ACTUALLY EXAMINE THEM.

Use the professional game-art, animation,
combat-readability and visual-fidelity
standards we previously established.

Do not simply catalogue videos.

Do not summarize video descriptions.

Do not build another Video Lab interface.

Use the existing internal video software
to examine what the footage demonstrates.

==================================================
1. RECOVER ALL GITHUB VIDEOS
==================================================

Inspect:

public/assets/aistudio/
pipeline/video_lab/
.github/skills/kizuna-video-reference-craft/
existing reference manifests
existing checkpoints

Find every newly uploaded reference video.

Deduplicate using file hashes.

Record:

VIDEO_ID
GAME
PATH
DURATION
RESOLUTION
FPS
SHA256
PREVIOUS_ANALYSIS
REMAINING_SEGMENTS

Preserve all original footage.

Resume from verified checkpoints.

Do not repeat completed analysis.

==================================================
2. ACTUALLY EXAMINE THE FOOTAGE
==================================================

Use available:

FFMPEG
FFPROBE
OPENCV
VIDEO ANALYSIS MODEL
BROWSER/VM

Process one approximately 60-second
video window per bounded task.

Inspect consecutive frames for
important movements and attacks.

Record actual timestamps.

Do not invent observations.

==================================================
3. PROFESSIONAL VISUAL FIDELITY
==================================================

For each reference game examine:

CHARACTER CONSTRUCTION
ANATOMY
PROPORTIONS
SILHOUETTE
GEOMETRY
SCULPTING
SURFACE DETAIL
MATERIALS
TEXTURES
LIGHTING
SHADOWS
COLOUR
COMPOSITION
ENVIRONMENTAL DETAIL
VISUAL HIERARCHY
ANIMATION
SECONDARY MOTION
ARTISTIC COHERENCE.

Explain what makes the game look
professionally finished.

Identify how details remain readable
at actual gameplay camera distance.

==================================================
4. CHARACTER MOVEMENT & LIFE
==================================================

Analyze:

IDLE BREATHING
WEIGHT SHIFT
WALKING
RUNNING
TURNING
ACCELERATION
DECELERATION
FOOT PLANTING
DASHING
ATTACKING
CASTING
HIT REACTIONS
RECOVERY.

Study:

CAPE RIPPLING
FABRIC DEFORMATION
HAIR MOVEMENT
FUR MOVEMENT
FEATHER MOVEMENT
ARMOUR ARTICULATION
WEAPON INERTIA
SECONDARY MOTION.

Explain why characters appear alive
rather than skating across the floor.

==================================================
5. COMBAT VISUAL FIDELITY
==================================================

For each relevant attack examine:

ANTICIPATION
TARGETING
TELEGRAPH
CAST POSE
RELEASE
PROJECTILE FORMATION
TRAJECTORY
TRAIL
CONTACT
IMPACT
DAMAGE FEEDBACK
RESIDUE
RECOVERY
PLAYER DODGE RESPONSE.

Determine how the player understands
what is happening without reading text.

==================================================
6. PROJECTILE IDENTITY
==================================================

Study whether each projectile
visually represents its name.

FIREBALL:
Recognizable turbulent combustion.

METEOR:
Visible descent from above.

BLIZZARD:
Falling ice and individual impacts.

FROSTBOLT:
Crystalline ice construction.

HOOK:
Visible hook, tether, catch and pull.

ELASTIC ATTACK:
Stretch, tension and recoil.

SWORD:
Physical blade motion and contact.

Study scale relative to characters.

Identify why different attacks
have distinct silhouettes and movement.

==================================================
7. TELEGRAPH & HITBOX COMMUNICATION
==================================================

Analyze:

WARNING SHAPE
WARNING DURATION
TARGET LOCK
PROJECTILE ORIGIN
PROJECTILE PATH
IMPACT LOCATION
DAMAGE TIMING
SAFE AREA
DODGE WINDOW.

Determine whether visible warning,
projectile and impact appear synchronized.

Do not infer exact hidden hitboxes
from reference video alone.

Use KIZUNA telemetry for exact
collision and damage verification.

==================================================
8. ENVIRONMENTAL IMMERSION
==================================================

Examine:

ARCHITECTURE
INDIVIDUAL PROPS
VEGETATION
WATER
WEATHER
FIRE
LIGHT SOURCES
SHADOW MOVEMENT
ENVIRONMENTAL ANIMATION
OCCUPATION
WEAR
MATERIAL CONSTRUCTION
BACKGROUND DETAIL.

Determine why environments feel
inhabited and believable.

Study how the world remains coherent
without repeating identical geometry.

==================================================
9. ARTISTIC RESEARCH
==================================================

Apply the Master Art Department Skill.

Study transferable principles from:

BASQUIAT
KEITH HARING
NORMAN LEWIS
HEDDA STERNE
LEE KRASNER
JOAN MITCHELL
RAUSCHENBERG
JASPER JOHNS
DAPHNE ODJIG
ALEX JANVIER
INDIGENOUS GROUP OF SEVEN.

Also use established research on:

GLOBAL ART HISTORY
FASHION
ARMOUR
WEAPONS
METALLURGY
ARCHITECTURE
SCI-FI
WUXIA
XIANXIA
LIGHT NOVELS
ANIME.

Connect relevant artistic principles
to actual visual deficiencies.

Do not copy recognizable artwork.

==================================================
10. KIZUNA PRODUCTION COMPARISON
==================================================

For each important reference:

Capture 30–60 seconds of actual
KIZUNA production gameplay.

Use comparable:

CAMERA DISTANCE
CHARACTER SCALE
MOVEMENT
ATTACK CLASS
ENVIRONMENTAL CONDITIONS.

Compare:

REFERENCE VIDEO
vs
KIZUNA VIDEO.

Inspect both at normal playback speed
and frame by frame.

Do not compare against static mockups.

==================================================
11. ASCII ART FIDELITY
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Determine whether KIZUNA reproduces
the reference game's quality of:

FORM
DEPTH
MATERIALS
CONTOURS
LIGHTING
TEXTURE
MOVEMENT
DETAIL DENSITY
VISUAL CLARITY.

Identify repetitive glyph patterns.

Research material-specific mark-making.

Do not solve poor source geometry
by adding random ASCII characters.

==================================================
12. SOURCE ART & ENGINE AUDIT
==================================================

When a visual defect is found,
trace its actual source.

Determine whether caused by:

SOURCE MODEL
GEOMETRY
RIGGING
SKINNING
ANIMATION
SECONDARY MOTION
MATERIAL
TEXTURE
LIGHTING
ASCII SHADER
KPACK
PROJECTION
CAMERA
PROJECTILE ENGINE
TELEGRAPH ENGINE
COLLISION
RENDERING.

Do not blame the shader for
unfinished source artwork.

Do not redesign attacks to hide
missing engine capabilities.

==================================================
13. VISUAL QUALITY ASSESSMENT
==================================================

For each reference comparison evaluate:

A. ARTISTIC FIDELITY
B. CHARACTER FIDELITY
C. ANIMATION QUALITY
D. MATERIAL QUALITY
E. ENVIRONMENTAL IMMERSION
F. PROJECTILE IDENTITY
G. TELEGRAPH READABILITY
H. HITBOX/VISUAL CORRESPONDENCE
I. LIGHTING & SHADOWS
J. WORLD COHERENCE
K. GAMEPLAY CLARITY
L. PERFORMANCE.

Classify:

PASS
REPAIR
INSUFFICIENT_EVIDENCE
CREATOR_REVIEW.

Explain every judgment.

==================================================
14. RESEARCH-TO-REPAIR REQUIREMENT
==================================================

Every confirmed deficiency must produce:

DEFECT_ID
REFERENCE_VIDEO
REFERENCE_TIMESTAMP
KIZUNA_TIMESTAMP
OBSERVED_DIFFERENCE
ROOT_CAUSE
AFFECTED_FILES
REQUIRED_CHANGE
EXPECTED_VISUAL_RESULT
TEST_COMMAND
VIDEO_RETEST
PASS_CRITERIA
ROLLBACK.

Prefer shared engine corrections
over hundreds of individual workarounds.

==================================================
15. PROTECT ORIGINAL CREATOR WORK
==================================================

Preserve the last creator-authored
pre-overhaul Sandbox attacks.

Historical Excel is secondary
where later Sandbox revisions exist.

Artwork may improve to strengthen
recognition and artistic quality.

Do not replace unique boss mechanics
with generic attack templates.

==================================================
16. MANDATORY VIDEO COLD TEST
==================================================

After every meaningful visual repair:

BUILD
→ LAUNCH ACTUAL GAME
→ RECORD 30–60 SECONDS
→ ANALYZE FRAMES
→ COMPARE REFERENCE
→ CHECK ENGINE TELEMETRY
→ FIX REMAINING DEFECTS
→ RECORD AGAIN.

Code PASS is not visual PASS.

Screenshot PASS is not animation PASS.

Creator approval remains separate.

==================================================
17. AI EXECUTION STABILITY
==================================================

Previous agent execution failed when
full tests and Chromium/SwiftShader
ran simultaneously.

Prevent recurrence.

Use:

ONE VIDEO WORKER.
BOUNDED 60-SECOND SEGMENTS.
DISK-FIRST FINDINGS.
ATOMIC CHECKPOINTS.
NO DUPLICATE FULL TEST SUITES.
NO CONCURRENT GPU-HEAVY JOBS.

Resume instead of restarting.

==================================================
18. MULTI-AGENT RESEARCH
==================================================

Use maximum safe parallelism.

Assign independent research domains.

Do not duplicate video windows.

One writer/file.
One integration owner.

Allow lightweight research in parallel.

Serialize GPU-heavy operations.

Wait for genuine dependencies.

==================================================
19. REQUIRED OUTPUT
==================================================

Create/update:

pipeline/video_lab/
VIDEO_FIDELITY_AUDIT.md

pipeline/video_lab/
REFERENCE_ATTACK_ANALYSIS.md

pipeline/
KIZUNA_VISUAL_FIDELITY_GAP_MATRIX.md

pipeline/
ANVIL2D_ART_ENGINE_REPAIR_WORKLIST.md

Include:

- actual videos examined
- exact timestamps
- relevant frame evidence
- artistic observations
- gameplay observations
- KIZUNA comparisons
- code-level findings
- root causes
- implementation tasks
- creator review requirements.

Do not return generic research summaries.

==================================================
20. FINAL DELIVERABLE
==================================================

Report:

1. Which GitHub videos were examined.
2. What professional techniques were observed.
3. Why those techniques work.
4. Where KIZUNA falls short.
5. Which source-art deficiencies exist.
6. Which engine deficiencies exist.
7. Which changes should be made.
8. Which fixes are highest priority.
9. Which findings are already solved.
10. What evidence remains unavailable.

FINAL DIRECTIVE:

WATCH MY GITHUB VIDEOS.

STUDY THE ACTUAL ART AND GAMEPLAY.

COMPARE THEM AGAINST KIZUNA.

IDENTIFY WHY PROFESSIONAL GAMES
LOOK AND MOVE BETTER.

IDENTIFY WHAT OUR ENGINE IS MISSING.

MAKE ARTISTIC QUALITY MEASURABLE
WHERE POSSIBLE.

DO NOT INVENT RESEARCH FINDINGS.

DO NOT BUILD ANOTHER VIDEO LAB.

DO NOT MODIFY MY ORIGINAL ATTACK IDEAS.

PRODUCE EVIDENCE-GROUNDED
ART AND ENGINE REPAIR TASKS.

WATCH → ANALYZE → COMPARE
→ TRACE → PLAN → VERIFY.
What I would insist on seeing in the results
Neon should produce actual observations like these, not simply say “Dota 2 has good animations.”

Reference	Specific observation required	KIZUNA comparison
Dota 2	How character weight, foot placement, and attack release are animated	Why Happi or bosses appear to skate
Diablo II: Resurrected	How spells are constructed, animated, and visually distinguished	Why KIZUNA's fireballs and ice attacks look generic
WoW	How boss warnings, spell travel, impact, and dodging communicate danger	Why telegraphs and projectiles disagree
PoE2	How materials, impacts, and animation make abilities feel substantial	Why attacks lack weight
Stardew Valley	How small objects and environmental details create a complete world	Why KIZUNA environments feel empty or artificial
Secret of Mana	How sprite animation, colour, and scenery form one visual identity	Why KIZUNA's characters and environments feel disconnected
One additional acceptance requirement
Every significant finding must be supported by an actual timestamp and an observed visual event.

For example:

Reference: character plants a foot during a turn.
KIZUNA: foot continues moving while the body translates.
Likely problem: stance-foot position isn't preserved.
Engineering investigation: IK target and root-motion synchronization.
Verification: compare world-space foot displacement during the stance phase.
That is the level of detail needed to turn your reference library into useful engine improvements.

The goal is for Neon to tell you exactly why KIZUNA currently looks unfinished, what professional games do differently, and which specific parts of Anvil2D need to change.
ANVIL2D — MASTER ART DEPARTMENT 2.0
DEEP RESEARCH, VISUAL FIDELITY & PRODUCTION

PRIORITY: P0

MISSION:

Upgrade our EXISTING Master Art Department Skill
into a professional, research-driven art production
and visual quality-control system.

The skill must guide KIZUNA and future
Anvil2D games from artistic research through
finished, animated, production-ready assets.

THIS IS NOT ANOTHER ART PROMPT.

IT IS OUR PERMANENT ART DEPARTMENT.

==================================================
1. AUDIT BEFORE MODIFYING
==================================================

Locate the existing:

.github/skills/anvil2d-master-art-department/

Also inspect:

- Living Art Direction Skill
- universe_art_bible.mjs
- Video Reference Craft Skill
- permanent Art Ledger
- GitHub reference videos
- existing artist research
- Creator Sandbox
- Character Forge
- Item Forge
- Boss Forge
- Part Catalog
- Nano Banana integration
- ASCII material pipeline
- Cold Review Workbench

Preserve existing useful instructions.

Update the existing skill in place.

Do not create competing art skills,
renderers, Forges or research systems.

==================================================
2. BUILD A MULTIDISCIPLINARY ART TEAM
==================================================

Assign specialist responsibilities:

ART DIRECTOR
FINE ART HISTORIAN
GLOBAL ART RESEARCHER
CONCEPT ARTIST
CHARACTER DESIGNER
CREATURE DESIGNER
SCULPTOR
ENVIRONMENT ARTIST
ARCHITECTURAL DESIGNER
FASHION/COSTUME DESIGNER
ARMOUR DESIGNER
WEAPON DESIGNER
METALLURGY SPECIALIST
MATERIAL/TEXTURE ARTIST
COLOUR SCRIPT ARTIST
LIGHTING ARTIST
RIGGER/SKINNING SPECIALIST
ANIMATION DIRECTOR
CLOTH/SECONDARY MOTION SPECIALIST
VFX ARTIST
CINEMATIC DIRECTOR
ASCII/PIXEL ART SPECIALIST
TECHNICAL ARTIST
GAMEPLAY READABILITY DESIGNER
VISUAL QA DIRECTOR.

Use actual available agent capacity.

These are functional review roles,
not claims of professional employment.

==================================================
3. DEEP RESEARCH ON MY FAVOURITE ARTISTS
==================================================

Study:

JEAN-MICHEL BASQUIAT
KEITH HARING
NORMAN LEWIS
HEDDA STERNE
LEE KRASNER
JOAN MITCHELL
ROBERT RAUSCHENBERG
JASPER JOHNS
DAPHNE ODJIG
ALEX JANVIER

INDIGENOUS GROUP OF SEVEN:

Daphne Odjig
Alex Janvier
Norval Morrisseau
Jackson Beardy
Carl Ray
Eddy Cobiness
Joseph Sanchez.

Research actual artwork and artistic methods.

For each artist examine:

- at least three representative artworks
  where accessible
- different artistic periods
- composition
- line and gesture
- colour relationships
- form and silhouette
- mark-making
- material techniques
- layering
- rhythm
- visual movement
- emotional expression
- artistic experimentation.

Record artwork titles, dates,
mediums and authoritative sources.

Do not fabricate inaccessible research.

Do not copy recognizable artworks.

==================================================
4. GLOBAL ART HISTORY
==================================================

Research significant traditions across:

AFRICA
EUROPE
EAST ASIA
SOUTH ASIA
SOUTHEAST ASIA
CENTRAL ASIA
MIDDLE EAST
INDIGENOUS AMERICAS
LATIN AMERICA
OCEANIA.

Study distinct traditions in:

PAINTING
DRAWING
SCULPTURE
ARCHITECTURE
CERAMICS
METALWORK
TEXTILES
CARVING
PRINTMAKING
CALLIGRAPHY
MIXED MEDIA
CONTEMPORARY ART.

Use museum collections,
artist foundations and scholarship.

Research individual cultures accurately.

Do not generalize entire continents.

Respect cultural and sacred imagery.

==================================================
5. HOW GREAT ART IS ACTUALLY MADE
==================================================

Research professional artistic workflows:

REFERENCE COLLECTION
THUMBNAIL SKETCHES
GESTURE DRAWING
ANATOMY
PERSPECTIVE
FORM CONSTRUCTION
VALUE STUDIES
COLOUR STUDIES
COMPOSITION
MATERIAL STUDIES
SCULPTING
TEXTURE PAINTING
LIGHTING
EDGE CONTROL
DETAIL PASSES
FINAL POLISH.

For every technique explain:

WHAT IT DOES
WHY IT WORKS
HOW ARTISTS APPLY IT
HOW IT AFFECTS THE VIEWER
HOW ANVIL2D CAN APPLY IT.

Do not provide generic art definitions.

==================================================
6. FASHION, WEAPONS & WORLD HISTORY
==================================================

Research:

GLOBAL FASHION HISTORY
HAUTE COUTURE
TEXTILE CONSTRUCTION
TAILORING
DRAPING
ARMOUR
WEAPON DESIGN
METALLURGY
JEWELLERY
WATCHMAKING
CERAMICS
WOODWORKING
HISTORICAL ARCHITECTURE
WORLD CIVILIZATIONS
SCIENCE FICTION
INDUSTRIAL DESIGN
WUXIA
XIANXIA
LIGHT NOVELS
ANIME.

Understand:

HOW OBJECTS ARE CONSTRUCTED
WHY MATERIALS ARE SELECTED
HOW COMPONENTS CONNECT
HOW OBJECTS AGE
HOW EQUIPMENT MOVES
HOW CULTURE INFLUENCES DESIGN.

Apply to original KIZUNA worldbuilding.

==================================================
7. PROFESSIONAL GAME ART RESEARCH
==================================================

Study actual gameplay and production
techniques from:

DOTA 2 / SOURCE 2
WORLD OF WARCRAFT
DIABLO II RESURRECTED / ROTW
PATH OF EXILE
PATH OF EXILE 2
WARCRAFT III
STARCRAFT II
SECRET OF MANA
STARDEW VALLEY
MIDWAY OF MADNESS.

Research:

CHARACTER MODELLING
RIGGING
SKINNING
LOCOMOTION
SECONDARY MOTION
MATERIALS
ENVIRONMENTS
PROJECTILES
TELEGRAPHS
LIGHTING
VFX
CINEMATICS
UI
GAMEPLAY READABILITY.

Study relevant technical workflows from:

BLENDER
UNREAL
UNITY
GODOT
SOURCE 2
BLIZZARD EDITORS.

==================================================
8. EXAMINE MY GITHUB VIDEOS
==================================================

Recover all creator-uploaded videos.

Inspect:

public/assets/aistudio/
pipeline/video_lab/
.github/skills/kizuna-video-reference-craft/
existing research manifests
existing checkpoints.

Deduplicate using hashes.

Resume previously completed analysis.

Do not delete original footage.

Do not build another Video Lab UI.

==================================================
9. ACTUAL VIDEO EXAMINATION
==================================================

Use existing internal video-analysis software.

Process approximately 60-second windows.

For each window:

1. Decode actual frames.
2. Identify relevant visual events.
3. Inspect significant sequences.
4. Record timestamps.
5. Analyze artistic construction.
6. Analyze animation and movement.
7. Analyze materials and lighting.
8. Analyze combat readability.
9. Save evidence.
10. Update checkpoint.

Inspect consecutive frames for
important attack and animation sequences.

Do not claim viewing based on thumbnails.

==================================================
10. VISUAL FIDELITY ANALYSIS
==================================================

For each reference examine:

ANATOMY
PROPORTIONS
SILHOUETTE
GEOMETRY
SURFACE DETAIL
MATERIALS
TEXTURES
LIGHTING
SHADOWS
COLOUR
COMPOSITION
ENVIRONMENTAL DENSITY
ANIMATION
SECONDARY MOTION
VISUAL COHERENCE.

Explain why the artwork appears
complete and professionally crafted.

Distinguish detail from visual noise.

==================================================
11. CHARACTER ANIMATION ANALYSIS
==================================================

Study:

BREATHING
IDLE WEIGHT SHIFT
WALKING
RUNNING
TURNING
ACCELERATION
DECELERATION
FOOT PLANTING
DASHING
ATTACKING
CASTING
HIT REACTIONS
RECOVERY.

Also study:

CAPE RIPPLING
FABRIC DEFORMATION
HAIR MOVEMENT
FUR
FEATHERS
ARMOUR ARTICULATION
WEAPON INERTIA.

Identify why professional characters
look alive rather than skating.

==================================================
12. PROJECTILE & COMBAT ART
==================================================

Analyze:

ANTICIPATION
TELEGRAPH
RELEASE
PROJECTILE FORMATION
TRAJECTORY
TRAIL
CONTACT
IMPACT
DAMAGE FEEDBACK
RECOVERY
PLAYER DODGE RESPONSE.

A fireball must look like fire.

A meteor must visibly descend.

Ice must communicate crystalline material.

Tethers must stretch and recoil.

Weapons must show physical contact.

Preserve original creator attack identities.

==================================================
13. MODULAR ENVIRONMENT ART
==================================================

Research what physically makes up:

CITADELS
CATHEDRALS
CASTLES
TEMPLES
PALACES
FORTRESSES
HISTORICAL CITIES.

Decompose into:

FOUNDATIONS
COLUMNS
ARCHES
VAULTS
GATES
STAIRS
WINDOWS
SCULPTURES
BRAZIERS
STONEWORK
METALWORK
VEGETATION
MACHINERY
ENVIRONMENTAL PROPS.

Research each component individually.

Use Nano Banana for concept/material
candidates where appropriate.

Assemble actual assets using existing Forge.

Do not generate complete environments
as flattened final screenshots.

==================================================
14. KIZUNA'S CANONICAL ART DIRECTION
==================================================

KIZUNA begins in a beautiful,
colourful, cheerful living world.

Darkness emerges gradually
through the canonical story.

Preserve:

SAHRA MISSING
→ HAPPI SEARCHES
→ FALL
→ CITADEL ARRIVAL.

Artistic identity:

EXPRESSIVE PAINTERLY ASCII
ORGANIC SHAPES
RICH MATERIALS
LIVING ENVIRONMENTS
MEDIEVAL CRAFTSMANSHIP
MYSTICAL SCI-FI
ANCIENT SUPERNATURAL POWER
PROGRESSIVE DARKNESS.

Do not make everything black and gold.

==================================================
15. ASCII AS AN ARTISTIC MEDIUM
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Research:

GLYPH VARIETY
MATERIAL-SPECIFIC GLYPH BANKS
DIRECTIONAL HATCHING
GESTURAL MARK-MAKING
STIPPLING
DITHERING
ORGANIC CONTOURS
COLOUR RELATIONSHIPS
LAYERED SHADING
SURFACE DETAIL
ANIMATION STABILITY.

Stop rendering all materials
with identical repetitive glyphs.

Do not add random glyph noise.

Preserve original authored KPACK artwork.

==================================================
16. AUDIT KIZUNA AGAINST THE RESEARCH
==================================================

Inspect actual production gameplay.

Audit:

HAPPI
ALL BOSSES
MOBS
WEAPONS
ARMOUR
ITEMS
DROP SKILLS
PROJECTILES
ENVIRONMENTS
LIGHTING
UI
CINEMATICS.

Classify:

LOW_DETAIL
BAD_ANATOMY
FOOT_SLIDING
MISSING_BREATHING
MISSING_CLOTH_MOTION
BAD_SKINNING
RIGID_GEOMETRY
REPETITIVE_ASCII
GENERIC_MATERIAL
POOR_LIGHTING
VISUAL_DESYNC
ART_STYLE_MISMATCH.

Find exact causes.

Do not assume all defects originate
in the ASCII shader.

==================================================
17. ART RESEARCH TO ENGINE REPAIR
==================================================

Every significant finding must produce:

REFERENCE
OBSERVED_TECHNIQUE
WHY_IT_WORKS
KIZUNA_EQUIVALENT
CURRENT_DEFECT
SOURCE_ART_GAP
ENGINE_GAP
RECOMMENDED_FIX
EXPECTED_VISUAL_RESULT
VERIFICATION_METHOD.

Separate observed facts
from hypotheses.

Do not invent proprietary engine methods.

==================================================
18. MANDATORY VIDEO COLD TESTING
==================================================

After meaningful visual changes:

LAUNCH ACTUAL KIZUNA
→ RECORD 30–60 SECONDS
→ ANALYZE CONSECUTIVE FRAMES
→ COMPARE REFERENCE
→ CHECK ENGINE TELEMETRY
→ IDENTIFY REMAINING DEFECTS
→ REPAIR
→ RECORD AGAIN.

Code PASS is not visual PASS.

Screenshot PASS is not animation PASS.

Creator artistic approval is separate.

==================================================
19. ART QUALITY GATES
==================================================

Every asset must pass:

G1 CONCEPT
G2 SILHOUETTE
G3 ANATOMY/FORM
G4 CONSTRUCTION
G5 MATERIALS
G6 COLOUR/VALUE
G7 DETAIL
G8 ANIMATION
G9 LIGHTING
G10 ASCII TRANSLATION
G11 WORLD INTEGRATION
G12 GAMEPLAY READABILITY
G13 PERFORMANCE
G14 CREATOR APPROVAL.

Do not mark an asset complete
because it renders successfully.

==================================================
20. UPDATE THE EXISTING SKILL
==================================================

Update:

.github/skills/anvil2d-master-art-department/

Preserve existing useful content.

SKILL.md must remain concise.

Move detailed research into references:

preferred_artists.md
global_art_history.md
art_fundamentals.md
fashion_armour_metallurgy.md
wuxia_xianxia_anime.md
professional_game_art.md
github_video_findings.md
character_animation.md
modular_environment_art.md
material_ascii_grammar.md
visual_quality_gates.md
production_workflows.md.

Do not create another master art bible.

==================================================
21. VALIDATE THE SKILL
==================================================

Apply it to:

1. Happi locomotion and breathing.
2. Ronin animation.
3. Citadel modular architecture.
4. Fireball visual construction.
5. One Unique item.
6. One cinematic shot.

For each provide:

CURRENT_DEFECT
RESEARCH_EVIDENCE
ARTISTIC_PRINCIPLE
PROPOSED_CHANGE
EXPECTED_RENDER
VIDEO_TEST
CREATOR_STATUS.

Do not promote unapproved changes.

==================================================
22. ASYNCHRONOUS RESEARCH
==================================================

Use maximum safe available agents.

Assign independent research domains.

One shared evidence ledger.

One writer/file.
One integration owner.

No duplicate video windows.

No repeated completed research.

One video worker per constrained machine.

Avoid simultaneous Chromium,
FFmpeg and full test suites.

Checkpoint every verified task.

==================================================
23. FLASH-LITE IMPLEMENTATION TASKS
==================================================

Every task requires:

TASK_ID
EXACT_FILES
EXACT_FUNCTIONS
SOURCE_REFERENCES
CURRENT_FAILURE
ROOT_CAUSE
IMPLEMENTATION_STEPS
EXPECTED_VISUAL_RESULT
TEST_COMMAND
VIDEO_TEST
PASS_CRITERIA
ROLLBACK
DEPENDENCIES.

Helium owns architecture.

Flash-Lite executes atomic tasks.

No vague "improve art" assignments.

==================================================
24. REQUIRED DELIVERABLES
==================================================

Deliver:

UPDATED MASTER ART DEPARTMENT SKILL

CITED ARTIST RESEARCH

GLOBAL ART HISTORY RESEARCH

GITHUB VIDEO ANALYSIS

PROFESSIONAL GAME ART FINDINGS

KIZUNA VISUAL DEFECT MATRIX

ANVIL2D ART PIPELINE GAP AUDIT

FLASH-LITE ART REPAIR WORKLIST

SIX CALIBRATION CASE STUDIES

CREATOR REVIEW QUEUE.

Provide readable Markdown files.

Preserve original videos and assets.

==================================================
FINAL DIRECTIVE
==================================================

WE NEED AN ART DEPARTMENT THAT
ACTUALLY UNDERSTANDS ART.

RESEARCH MY FAVOURITE ARTISTS.

RESEARCH ART FROM AROUND THE WORLD.

STUDY HOW GREAT ARTISTS CREATE WORK.

WATCH MY GITHUB REFERENCE VIDEOS.

STUDY PROFESSIONAL GAME ART.

UNDERSTAND WHAT MAKES ASSETS COMPLETE.

UNDERSTAND HOW CHARACTERS MOVE.

UNDERSTAND HOW MATERIALS BEHAVE.

UNDERSTAND HOW WORLDS FEEL ALIVE.

APPLY THOSE LESSONS TO KIZUNA.

FIX SOURCE ART AND CONFIRMED ENGINE GAPS.

PRESERVE ORIGINAL CREATOR ATTACKS.

PRESERVE 1,152,000 ASCII CELLS.

DO NOT BUILD ANOTHER ENGINE OR FORGE.

UPDATE OUR PERMANENT ART DEPARTMENT SKILL.

RESEARCH → ANALYZE → DESIGN
→ CONSTRUCT → ANIMATE → RENDER
→ VIDEO VERIFY → REFINE.

DELIVER PROFESSIONAL ARTISTIC QUALITY
FOR KIZUNA AND FUTURE ANVIL2D GAMES.
. Research must include actual artwork, not just artist biographies

For every preferred artist, Neon should examine at least three representative works where accessible, documenting:

What materials and techniques were used.
How the composition was constructed.
How colour, form, and movement were expressed.
Which principles could improve KIZUNA.
Which elements should not be copied.
2. Video research must produce visual engineering decisions

For example:

Reference: Dota 2 character locomotion.

Observation to investigate: How foot planting, body acceleration, and secondary motion create convincing movement.

KIZUNA failure: Happi appears to skate.

Required investigation: Root-motion velocity, stance-foot locking, IK targets, and animation blending.

Acceptance: A 30–60-second gameplay recording demonstrating believable movement without visible foot sliding.

3. The skill must be tested before being trusted

I would require Neon to apply the completed skill to Happi, Ronin, the Citadel, a Fireball, one Unique item, and one cinematic shot.

If the skill produces only attractive descriptions rather than actionable design improvements, it fails validation.

My recommendation: Make this skill the permanent artistic authority for both products, while keeping KIZUNA's specific lore and approved artwork authoritative within their existing files.

The key change: The Art Department must now connect fine-art research → professional game-art techniques → actual GitHub video evidence → KIZUNA defects → precise production improvements → video cold testing.
ANVIL2D — P0 ARPG SKILLS & RAID MECHANICS RESEARCH

EXTEND EXISTING MASTER ART DEPARTMENT SKILL.

DO NOT CREATE A COMPETING SKILL.

MISSION:

Build a comprehensive, evidence-grounded
visual and technical reference library covering:

DIABLO II / RESURRECTED / ROTW
PATH OF EXILE
PATH OF EXILE 2
WORLD OF WARCRAFT THROUGH CATACLYSM.

Research how abilities, spells, projectiles,
boss attacks and raid mechanics are designed,
animated, telegraphed and implemented.

OUTPUT FORMAT:
TEXT + IMAGES ONLY.

NO VIDEO DELIVERABLES.
NO VIDEO LAB UI.
NO GAME ENGINE REPLACEMENT.

==================================================
1. DIABLO II SKILL RESEARCH
==================================================

Research every documented player skill
across the available classes and expansions.

Include:

AMAZON
ASSASSIN
BARBARIAN
DRUID
NECROMANCER
PALADIN
SORCERESS
WARLOCK / ROTW CONTENT WHERE VERIFIED.

For every skill record:

SKILL_ID
NAME
CLASS
ELEMENT
FUNCTION
CAST_ANIMATION
RELEASE_EVENT
PROJECTILE_APPEARANCE
PROJECTILE_SCALE
TRAJECTORY
TARGETING
AOE
CONTACT
DAMAGE_TIMING
IMPACT_EFFECT
RESIDUAL_EFFECT
COOLDOWN/RESOURCE
PLAYER_READABILITY.

Research important monster and boss abilities.

Prioritize:

FIREBALL
METEOR
BLIZZARD
FROZEN ORB
BONE PRISON
BONE SPEAR
FROST NOVA
LIGHTNING
CHAIN LIGHTNING
SUMMONS
CURSES
AREA DENIAL.

Verify mechanics against the correct
game version.

==================================================
2. PATH OF EXILE 1 & 2
==================================================

Research:

ACTIVE SKILLS
SUPPORT GEMS
PROJECTILE MODIFIERS
AREA SKILLS
CHANNELING
MOVEMENT SKILLS
TRAPS
MINES
TOTEMS
MINIONS
PERSISTENT EFFECTS
ELEMENTAL INTERACTIONS.

Study how combinations change:

ATTACK GEOMETRY
PROJECTILE COUNT
PROJECTILE BEHAVIOR
AOE SHAPE
TARGETING
ANIMATION
IMPACT
BUILD IDENTITY.

Distinguish PoE1 from PoE2.

Do not assume identical mechanics.

Research significant campaign,
endgame and pinnacle boss abilities
using version-specific sources.

==================================================
3. WORLD OF WARCRAFT THROUGH CATACLYSM
==================================================

Research historical WoW content from:

VANILLA / CLASSIC
THE BURNING CRUSADE
WRATH OF THE LICH KING
CATACLYSM.

Use original-era encounter mechanics
where the purpose is historical analysis.

Distinguish later Classic re-releases,
remasters and encounter adjustments.

Compile important abilities from:

- player classes
- dungeon bosses
- raid bosses
- world bosses
- notable elite encounters.

Prioritize comprehensive raid-boss coverage.

==================================================
4. WOW RAID ENCOUNTER LIBRARY
==================================================

Research raid encounters including:

VANILLA:
Molten Core
Onyxia's Lair
Blackwing Lair
Zul'Gurub
Ahn'Qiraj
Original Naxxramas.

BURNING CRUSADE:
Karazhan
Gruul's Lair
Magtheridon's Lair
Serpentshrine Cavern
Tempest Keep
Battle for Mount Hyjal
Black Temple
Zul'Aman
Sunwell Plateau.

WRATH OF THE LICH KING:
Naxxramas
Obsidian Sanctum
Eye of Eternity
Ulduar
Trial of the Crusader
Icecrown Citadel
Ruby Sanctum.

CATACLYSM:
Blackwing Descent
Bastion of Twilight
Throne of the Four Winds
Firelands
Dragon Soul
Baradin Hold.

Inventory every boss in scope.

Do not silently omit encounters.

Mark inaccessible or insufficiently
documented mechanics as UNVERIFIED.

==================================================
5. PRIORITY BOSS STUDIES
==================================================

Perform detailed analysis of:

RAGNAROS
ON YXIA / ONYXIA
NEFARIAN
C'THUN
KEL'THUZAD
ILLIDAN STORMRAGE
LADY VASHJ
KAEL'THAS SUNSTRIDER
KIL'JAEDEN
MALYGOS
YOGG-SARON
ALGALON
THE LICH KING
SINDRAGOSA
PROFESSOR PUTRICIDE
CHO'GALL
SINESTRA
ATRAMEDES
RAGNAROS (FIRELANDS)
DEATHWING ENCOUNTERS.

Use canonical boss names in final records.

Study both individual abilities and
complete encounter choreography.

==================================================
6. BOSS MECHANICS TAXONOMY
==================================================

Classify mechanics such as:

FRONTAL CONE
TAIL SWEEP
CLEAVE
GROUND AOE
FALLING PROJECTILE
METEOR
PERSISTENT HAZARD
SPREAD
STACK
SOAK
LINE ATTACK
CHAIN ATTACK
FIXATE
HOMING PROJECTILE
INTERRUPT
DISPEL
LINE OF SIGHT
KNOCKBACK
POSITIONAL BAIT
SUMMON
ADD MANAGEMENT
PHASE TRANSITION
ARENA TRANSFORMATION
ENVIRONMENTAL INTERACTION
MULTI-BOSS COORDINATION.

For each explain:

WHAT THE PLAYER SEES
WHAT THE PLAYER MUST DO
HOW THE WARNING WORKS
HOW DAMAGE OCCURS
WHY THE MECHANIC IS READABLE
WHAT MAKES IT DIFFICULT.

==================================================
7. VISUAL ATTACK ANATOMY
==================================================

For every representative ability analyze:

ANTICIPATION
CAST POSE
BODY LOADING
TARGET ACQUISITION
WARNING
TARGET LOCK
RELEASE
PROJECTILE FORMATION
TRAVEL
CONTACT
DAMAGE
IMPACT
RESIDUE
RECOVERY.

Record observed or documented timing.

Do not invent exact frame counts.

Distinguish:

VISIBLE OBSERVATION
DOCUMENTED GAME MECHANIC
ENGINEERING INFERENCE.

==================================================
8. PROJECTILE & TELEGRAPH RESEARCH
==================================================

Research how professional games represent:

FIREBALLS
FROSTBOLTS
METEORS
BLIZZARDS
LIGHTNING
BEAMS
NOVA WAVES
HOOKS
TETHERS
PHYSICAL SWEEPS
PERSISTENT FIELDS.

Study:

SHAPE
MATERIAL
SCALE
TRAJECTORY
SPEED
TRAIL
LIGHT EMISSION
IMPACT
DAMAGE AREA
DODGE WINDOW.

Determine whether the warning describes:

FIXED IMPACT
TRACKING TARGET
MOVING DANGER
EXPANDING AREA
MULTI-STAGE ATTACK.

Do not assume every historical game
uses modern ground telegraph indicators.

==================================================
9. ENGINEERING IMPLEMENTATION RESEARCH
==================================================

Research documented methods from:

UNREAL
UNITY
GODOT
SOURCE 2
WARCRAFT III EDITOR
STARCRAFT II EDITOR
AVAILABLE BLIZZARD TECHNICAL MATERIALS.

Investigate:

ANIMATION EVENTS
SOCKET TRANSFORMS
TARGET SNAPSHOTS
PROJECTILE MOVERS
TRAJECTORY PREDICTION
SWEPT COLLISION
AOE GEOMETRY
TELEGRAPH GENERATION
DAMAGE TIMING
VFX EVENT OWNERSHIP
RENDER INTERPOLATION.

Do not invent proprietary source code.

Do not claim exact WoW or PoE engine
implementation without technical evidence.

==================================================
10. TEXT & IMAGE RESEARCH ONLY
==================================================

Required evidence:

- written descriptions
- official skill artwork where permitted
- sourced gameplay screenshots
- annotated still frames
- mechanical diagrams
- attack-phase illustrations
- collision/telegraph diagrams
- comparison images.

Do not deliver MP4 or animated GIF files.

Do not embed full gameplay videos.

Respect image copyright and attribution.

Use original explanatory diagrams
where source imagery is unavailable.

==================================================
11. KIZUNA ATTACK MAPPING
==================================================

Map relevant findings to:

ALL CANONICAL BOSS ATTACKS
PLAYER WEAPONS
DROP SKILLS
SKILL FUSIONS
UNIQUE SPECIAL SPELLS
ELEMENTAL REACTIONS.

Prioritize:

ISOKA BUNGEE GUM
RONIN SWORD ATTACKS
FROST ICE CAGE
FROST BLIZZARD
BRINEBEARD HOOK
METEOR STORM
FIREBALL
NOVA.

Preserve original creator mechanics.

Historical Excel is secondary to
the last creator-edited pre-overhaul Sandbox.

==================================================
12. REFERENCE COMPARISON
==================================================

For every KIZUNA attack record:

KIZUNA_ATTACK_ID
CANONICAL_MECHANIC
REFERENCE_GAME
REFERENCE_ABILITY
SIMILARITY
ARTISTIC_LESSON
ANIMATION_LESSON
TELEGRAPH_LESSON
PROJECTILE_LESSON
ENGINEERING_LESSON
REQUIRED_ANVIL2D_CAPABILITY.

Do not copy abilities directly.

Extract transferable design principles.

==================================================
13. ART DEPARTMENT APPLICATION
==================================================

Use the existing Art Department Skill
to study:

FORM
SILHOUETTE
COLOUR
VALUE
LIGHTING
MATERIALS
ANIMATION
SECONDARY MOTION
COMPOSITION
VISUAL HIERARCHY
IMPACT
WORLD COHERENCE.

Translate findings into original
KIZUNA painterly ASCII artwork.

Preserve 1,152,000 ASCII cells.

Avoid generic recoloured projectiles.

==================================================
14. SEARCHABLE RESEARCH LIBRARY
==================================================

Extend the existing Art Department Skill.

Create reference modules:

diablo2_skill_visuals.md
poe1_skill_visuals.md
poe2_skill_visuals.md
wow_classic_raid_mechanics.md
wow_tbc_raid_mechanics.md
wow_wotlk_raid_mechanics.md
wow_cataclysm_raid_mechanics.md
boss_mechanic_taxonomy.md
projectile_telegraph_patterns.md
kizuna_attack_reference_mapping.md

Use stable IDs and consistent headings.

Keep SKILL.md concise.

Store detailed research in references.

Do not create a competing master database.

==================================================
15. RESEARCH QUALITY CONTROL
==================================================

Every researched ability requires:

SOURCE
GAME_VERSION
ABILITY_NAME
OWNER/CLASS/BOSS
MECHANIC
VISUAL_DESCRIPTION
ANIMATION
TARGETING
PROJECTILE
TELEGRAPH
IMPACT
PLAYER_COUNTERPLAY
KIZUNA_APPLICATION
EVIDENCE_CONFIDENCE.

Separate verified facts from inference.

No fabricated screenshots.

No invented attack timings.

No generic research summaries.

==================================================
16. MULTI-AGENT RESEARCH
==================================================

Assign non-overlapping domains:

DIABLO II
POE1
POE2
WOW VANILLA
WOW TBC
WOW WOTLK
WOW CATACLYSM
ENGINEERING METHODS
KIZUNA ATTACK MAPPING
ARTISTIC QA.

Use maximum safe available agents.

One writer/file.
One integration owner.

Use a shared evidence ledger.

No redundant research.

Checkpoint completed sections.

Avoid GPU-heavy video workloads.

==================================================
17. REQUIRED DELIVERABLES
==================================================

Deliver:

1. Complete researched ability inventory.
2. WoW raid-boss mechanics reference.
3. Projectile and telegraph taxonomy.
4. Text-and-image attack studies.
5. Version-specific source citations.
6. KIZUNA attack mapping.
7. Anvil2D capability gap analysis.
8. Art Department Skill update.
9. Flash-Lite implementation worklist.
10. Creator review queue.

Research completeness must be
measured against the encounter inventory.

Do not claim comprehensive coverage
while entries remain unexamined.

FINAL DIRECTIVE:

COMPILE DIABLO II SKILLS.

COMPILE POE1 AND POE2 SKILLS.

RESEARCH WOW RAID BOSSES
THROUGH CATACLYSM.

STUDY HOW EVERY IMPORTANT ATTACK
IS ANIMATED AND COMMUNICATED.

STUDY PROJECTILES AND TELEGRAPHS.

STUDY HOW PLAYERS RECOGNIZE DANGER.

STUDY THE DOCUMENTED ENGINEERING.

USE TEXT AND IMAGES ONLY.

MAP FINDINGS TO KIZUNA.

IDENTIFY WHAT ANVIL2D IS MISSING.

UPDATE OUR EXISTING ART DEPARTMENT SKILL.

PRESERVE ORIGINAL CREATOR ATTACKS.

NO NEW ENGINE.
NO NEW VIDEO LAB.
NO GENERIC REPLACEMENTS.

RESEARCH → DOCUMENT → COMPARE
→ MAP → PLAN → VERIFY.
One crucial requirement

The research must distinguish between three things:

What the ability actually does: Verified gameplay mechanics.
What the player sees: Animation, warning, projectile, impact, and effects.
How an engine could implement it: Documented methods or clearly labelled engineering proposals.

This prevents Neon from presenting guesses about Blizzard's internal engine as established facts.

My recommendation

Make this a permanent Combat Art & Encounter Design Research Division within the Master Art Department Skill.

It should serve both products:

KIZUNA: Better bosses, attacks, spells, projectiles, telegraphs, and combat readability.
Anvil2D: Reusable systems for designing sophisticated encounters in future games.

Main change: This expands the art research into a version-aware, text-and-image reference library of Diablo II, PoE1, PoE2, and World of Warcraft raid mechanics through Cataclysm, with every useful finding mapped to KIZUNA's original attack designs and Anvil2D's technical capabilities.

include season of discovery, and wow forever 

KIZUNA / ANVIL2D
P0 ART LEDGER CONSOLIDATION & IMPLEMENTATION

MODE:
RECOVER → RESEARCH → VALIDATE
→ CONSOLIDATE → FREEZE BASELINE
→ IMPLEMENT → VIDEO VERIFY → REFINE

PLANNING: GEMINI NEON
INTEGRATION: GEMINI HELIUM
ATOMIC TASKS: FLASH-LITE 3.5

CREATOR DIRECTIVE:

ALL artistic, visual, animation, gameplay,
combat and technical-art research must be
recorded in our EXISTING permanent Art Ledger.

DO NOT create another Art Ledger.

DO NOT create competing research databases.

DO NOT begin the full art implementation
until the required research is completed,
validated and consolidated.

After research is complete, the Art Ledger
must become an actionable production system
that guides improvements to KIZUNA
and our reusable Anvil2D Creator Engine.

==================================================
1. LOCATE EXISTING ART LEDGER
==================================================

Primary location:

.github/skills/
kizuna-video-reference-craft/SKILL.md

Existing checkpoint:

pipeline/video_lab/
video_reference_checkpoint.json

Also inspect:

- Master Art Department Skill
- Living Art Direction Skill
- existing research references
- GitHub reference videos
- existing visual QA reports
- existing CMP worklist
- universe_art_bible.mjs

Preserve all existing research.

Do not overwrite completed entries.

==================================================
2. USE ONE CANONICAL RESEARCH SYSTEM
==================================================

The existing Art Ledger owns:

RESEARCH INVENTORY
SOURCE REFERENCES
ARTISTIC FINDINGS
VIDEO FINDINGS
GAMEPLAY REFERENCES
ENGINEERING LESSONS
KIZUNA APPLICATIONS
IMPLEMENTATION STATUS
VISUAL QA EVIDENCE.

The Master Art Department Skill defines
HOW research and production are performed.

The Art Ledger records WHAT was learned.

The CMP worklist tracks implementation.

Do not duplicate these responsibilities.

==================================================
3. CONSOLIDATE ALL ARTIST RESEARCH
==================================================

Include completed research on:

BASQUIAT
KEITH HARING
NORMAN LEWIS
HEDDA STERNE
LEE KRASNER
JOAN MITCHELL
RAUSCHENBERG
JASPER JOHNS
DAPHNE ODJIG
ALEX JANVIER

INDIGENOUS GROUP OF SEVEN:

Daphne Odjig
Alex Janvier
Norval Morrisseau
Jackson Beardy
Carl Ray
Eddy Cobiness
Joseph Sanchez.

Include relevant global art history.

Record actual artworks, methods,
composition, colour, gesture,
materials, symbolism and mark-making.

Preserve cultural context and attribution.

==================================================
4. CONSOLIDATE CRAFT RESEARCH
==================================================

Include:

DRAWING
PAINTING
SCULPTURE
ARCHITECTURE
FASHION
COSTUME
TEXTILES
ARMOUR
WEAPONS
METALLURGY
JEWELLERY
WATCHMAKING
CERAMICS
WOODWORKING
WORLD HISTORY
SCIENCE FICTION
WUXIA
XIANXIA
LIGHT NOVELS
ANIME.

Record how objects are constructed,
why they look the way they do,
and how they move.

==================================================
5. CONSOLIDATE GAME RESEARCH
==================================================

Include:

DIABLO II / RESURRECTED / ROTW
PATH OF EXILE
PATH OF EXILE 2
WORLD OF WARCRAFT THROUGH CATACLYSM
DOTA 2 / SOURCE 2
WARCRAFT II
WARCRAFT III
STARCRAFT
STARCRAFT II
SECRET OF MANA
STARDEW VALLEY
MIDWAY OF MADNESS.

Include:

SKILLS
SPELLS
PROJECTILES
TELEGRAPHS
BOSS MECHANICS
RAID MECHANICS
ANIMATION
MOVEMENT
MATERIALS
ENVIRONMENTS
CINEMATICS
UI
VISUAL READABILITY.

==================================================
6. COMPLETE WOW RAID RESEARCH
==================================================

Inventory raid bosses from:

VANILLA
THE BURNING CRUSADE
WRATH OF THE LICH KING
CATACLYSM.

For each important mechanic record:

BOSS
RAID
GAME VERSION
ABILITY
CAST ANIMATION
TARGETING
WARNING
PROJECTILE
TRAJECTORY
IMPACT
DAMAGE REGION
PLAYER COUNTERPLAY
VISUAL IDENTITY
KIZUNA APPLICATION.

Use text and images.

No video deliverables for this library.

==================================================
7. COMPLETE GITHUB VIDEO RESEARCH
==================================================

Resume from the existing checkpoint.

Find newly uploaded videos.

Deduplicate using SHA-256.

Analyze approximately 60-second windows.

Inspect consecutive frames for
important attack and animation sequences.

Record:

VIDEO_ID
SOURCE
TIMESTAMP
OBSERVED_EVENT
VISUAL_TECHNIQUE
ANIMATION
PROJECTILE
TELEGRAPH
IMPACT
PLAYER_RESPONSE
ARTISTIC_LESSON
ENGINEERING_LESSON.

Preserve original videos.

Do not reanalyze verified completed windows.

==================================================
8. ART LEDGER RECORD CONTRACT
==================================================

Every research finding requires:

RECORD_ID
CATEGORY
SUBJECT
SOURCE
SOURCE_VERSION
ARTIST_OR_GAME
TIMESTAMP_OR_ARTWORK
OBSERVATION
DOCUMENTED_FACTS
INFERENCES
ARTISTIC_PRINCIPLE
ENGINEERING_PRINCIPLE
KIZUNA_RELEVANCE
ANVIL2D_RELEVANCE
EVIDENCE_PATH
CONFIDENCE
REVIEW_STATUS
IMPLEMENTATION_TASK_ID.

Use stable IDs.

Do not fabricate missing fields.

Use NOT_AVAILABLE where appropriate.

==================================================
9. RESEARCH COMPLETENESS
==================================================

Maintain an explicit coverage matrix.

Statuses:

NOT_STARTED
IN_PROGRESS
EVIDENCE_COLLECTED
VALIDATED
BLOCKED
NOT_APPLICABLE.

Research is complete only when:

- required subjects are inventoried
- accessible evidence is examined
- findings are documented
- duplicates are reconciled
- important claims are sourced
- missing evidence is identified
- KIZUNA applications are mapped
- independent review is complete.

Do not declare research complete
merely because files exist.

==================================================
10. PREVENT RESEARCH DUPLICATION
==================================================

Before each task:

1. Search existing Art Ledger.
2. Check research checkpoint.
3. Check source hashes.
4. Check assigned ownership.
5. Determine missing evidence.
6. Research only the gap.

One primary researcher per source.

Independent QA may review conclusions.

Do not repeat entire research batches.

==================================================
11. ART LEDGER ARCHITECTURE
==================================================

Keep SKILL.md concise.

Store detailed research in existing
reference files or linked Markdown records.

Use:

SKILL.md:
Workflow, triggers, standards.

REFERENCES:
Detailed research and evidence.

CHECKPOINT:
Completed research and resume state.

CMP WORKLIST:
Implementation tasks.

Do not place enormous research dumps
inside SKILL.md.

Preserve stable links between records.

==================================================
12. VALIDATE THE RESEARCH
==================================================

Independent reviewers examine:

SOURCE ACCURACY
ARTISTIC INTERPRETATION
GAMEPLAY MECHANICS
ENGINEERING CLAIMS
CULTURAL CONTEXT
KIZUNA RELEVANCE
DUPLICATION
MISSING EVIDENCE.

Distinguish:

VERIFIED
INFERRED
PROPOSED
UNVERIFIED.

Do not present inferred engine behavior
as documented proprietary implementation.

==================================================
13. RESEARCH FREEZE GATE
==================================================

Once the required research inventory
has passed validation:

Create a versioned research baseline.

Record:

LEDGER_VERSION
RESEARCH_COVERAGE
SOURCE_HASHES
VALIDATED_FINDINGS
KNOWN_GAPS
CREATOR_DECISIONS
CHECKPOINT.

Freeze the baseline against
uncontrolled modification.

Future research may be appended
through versioned revisions.

Do not freeze the ability to improve it.

==================================================
14. IMPLEMENTATION MAPPING
==================================================

Convert every actionable finding into:

ALREADY_SOLVED
ART_PRODUCTION_TASK
ENGINE_REPAIR_TASK
ANIMATION_TASK
VFX_TASK
ENVIRONMENT_TASK
CINEMATIC_TASK
CREATOR_DECISION
BLOCKED
NOT_APPLICABLE.

Every task must reference its
Art Ledger evidence.

No unsupported art redesigns.

==================================================
15. PRIORITIZE SHARED ROOT CAUSES
==================================================

Before changing hundreds of assets,
identify common failures:

BAD_SOURCE_GEOMETRY
POOR_RIGGING
FOOT_SLIDING
MISSING_BREATHING
RIGID_CLOTH
WEAK_MATERIALS
REPETITIVE_ASCII
GENERIC_PROJECTILES
BAD_TELEGRAPHS
PROJECTION_MISMATCH
POOR_LIGHTING
INCOMPLETE_ENVIRONMENTS
WEAK_CINEMATICS.

Fix shared engine/pipeline defects first.

Preserve creator-authored attack identity.

==================================================
16. IMPLEMENT THROUGH EXISTING ENGINE
==================================================

Use:

ANVIL2D
CREATOR SANDBOX
CHARACTER FORGE
ITEM FORGE
BOSS FORGE
PART CATALOG
EXISTING ASCII PIPELINE
EXISTING KPACK PIPELINE.

Do not create another engine.

Do not create another Forge.

Do not replace approved artwork blindly.

Nano Banana may produce editable
concept/material candidates.

Final assets must pass through
the existing production pipeline.

==================================================
17. IMPLEMENTATION QUALITY LOOP
==================================================

For each approved task:

ART LEDGER FINDING
→ EXACT DEFECT
→ SOURCE/ENGINE TRACE
→ IMPLEMENTATION
→ TARGETED TEST
→ ACTUAL GAMEPLAY CAPTURE
→ VISUAL COMPARISON
→ PERFORMANCE TEST
→ CREATOR REVIEW
→ CHECKPOINT.

Record 30–60 seconds of gameplay
for meaningful visual changes.

Repeat failed visual checks.

Do not claim completion from code alone.

==================================================
18. PRESERVE KIZUNA ART DIRECTION
==================================================

KIZUNA begins in a colourful,
beautiful and living fantasy world.

Darkness emerges gradually.

Preserve:

SAHRA MISSING
→ HAPPI SEARCHES
→ FALL
→ CITADEL ARRIVAL.

Use:

EXPRESSIVE PAINTERLY ASCII
ORGANIC SHAPES
MATERIAL-AWARE GLYPHS
LIVING ENVIRONMENTS
BELIEVABLE ANIMATION
LORE-DRIVEN DESIGN.

Preserve 1,152,000 ASCII cells.

Target 60 FPS on weak integrated GPUs.

==================================================
19. TWO SHIPPABLE PRODUCTS
==================================================

PRODUCT A:
KIZUNA COMPLETE EDITION.

PRODUCT B:
ANVIL2D CREATOR ENGINE.

Art Ledger findings must identify
which product requires the change.

Shared engine changes require
regression testing for both.

Keep independent release gates.

==================================================
20. FLASH-LITE TASK CONTRACT
==================================================

Every implementation task requires:

TASK_ID
PRODUCT
ART_LEDGER_RECORD_ID
PRIORITY
EXACT_FILES
EXACT_FUNCTIONS
DEPENDENCIES
CURRENT_DEFECT
ROOT_CAUSE
IMPLEMENTATION_STEPS
EXPECTED_VISUAL_RESULT
TEST_COMMAND
VIDEO_TEST
PASS_CRITERIA
ROLLBACK
NEXT_ACTION.

Helium owns architecture.

Flash-Lite executes atomic tasks.

No vague improvement instructions.

==================================================
21. SAFE ASYNC EXECUTION
==================================================

Use maximum safe available agents.

Research agents own distinct domains.

One writer/file.
One integration owner.

No duplicate source analysis.

Avoid simultaneous Chromium,
FFmpeg and full test suites.

One video worker on constrained hardware.

Checkpoint after each bounded task.

Wait for genuine dependencies.

==================================================
22. REQUIRED DELIVERABLES
==================================================

Update the existing Art Ledger.

Update the existing Master Art Department Skill.

Produce:

ART_LEDGER_COVERAGE_MATRIX.md
ART_LEDGER_RESEARCH_VALIDATION.md
ART_LEDGER_IMPLEMENTATION_MAPPING.md
KIZUNA_ART_AND_ENGINE_GAP_MATRIX.md
FLASHLITE_ART_IMPLEMENTATION_WORKLIST.md
ART_LEDGER_BASELINE_MANIFEST.md

Reuse existing canonical paths.

Do not create duplicate master reports.

==================================================
23. IMPLEMENTATION PHASE
==================================================

After the research baseline is validated
and creator approval is obtained:

Helium loads the approved worklist.

Use maximum safe asynchronous agents.

Implement READY tasks.

Run code and visual verification.

Update the Art Ledger with actual results.

Checkpoint every verified improvement.

Continue until authorized work is complete
or genuinely blocked.

Do not claim Gold prematurely.

==================================================
FINAL DIRECTIVE
==================================================

ALL RESEARCH GOES INTO
OUR EXISTING ART LEDGER.

NO COMPETING DATABASES.

NO DUPLICATE ART SKILLS.

FINISH THE REQUIRED RESEARCH.

VALIDATE THE FINDINGS.

FREEZE A VERSIONED BASELINE.

THEN IMPLEMENT THE RESEARCH.

EVERY IMPROVEMENT MUST TRACE
BACK TO ART LEDGER EVIDENCE.

USE OUR EXISTING ENGINE AND FORGES.

PRESERVE ORIGINAL CREATOR WORK.

VERIFY WITH ACTUAL GAMEPLAY VIDEO.

UPDATE THE LEDGER AFTER IMPLEMENTATION.

KEEP KIZUNA AND ANVIL2D
INDEPENDENTLY SHIPPABLE.

RESEARCH → VALIDATE → CONSOLIDATE
→ IMPLEMENT → RECORD → VERIFY
→ CHECKPOINT → NEXT.
One important architectural improvement

I recommend distinguishing three permanent sources of authority:

System	Responsibility
Master Art Department Skill	How agents research, design, construct, animate, and evaluate artwork
Existing Art Ledger	What research has established, with evidence and references
CMP Implementation Worklist	What changes must be made, by whom, and how completion is verified

That prevents the research from becoming disconnected from production.

One safeguard I'd add

Don't let the research phase become endless.

Define a required research inventory, validate it, and establish a versioned baseline.

Then begin implementation.

New findings can still be added later without forcing the entire project back into research mode.

The first implementation batch

After consolidation, I would prioritize:

Happi: Breathing, foot planting, locomotion, cloth movement.
Ronin: Weapon choreography, rigging, materials, contact.
Citadel: Modular architecture, organic detail, colour, lighting.
Fireball: Recognizable combustion and painterly ASCII.
ASCII shader: Material-aware glyph variation.
Cinematics: One complete directed scene.

Each task should link directly to the Art Ledger findings that justify it.

The key change: The Art Ledger becomes a permanent evidence-to-production system, not merely a collection of references. Research is completed and validated first, then translated into actual KIZUNA and Anvil2D improvements, with every result verified and recorded.
ANVIL2D — P0 EXPANDED ASCII GLYPH SYSTEM

CREATOR DIRECTIVE:

Our existing GPU ASCII renderer reportedly
uses only 14 glyphs.

This is insufficient for the detailed,
expressive painterly artwork we want.

EXPAND THE GLYPH VOCABULARY.

Preserve all 1,152,000 ASCII cells.

Do not create another renderer.

Do not reduce rendering resolution.

==================================================
1. AUDIT CURRENT GLYPH SYSTEM
==================================================

Inspect:

webgl_ascii_shader.mjs
ascii_material_shaders.mjs
ascii_rasterizer_128.mjs
universe_art_bible.mjs

Identify:

- available glyphs
- actual glyph usage
- atlas layout
- glyph selection logic
- repetition frequency
- material differentiation
- performance costs

Measure actual output distributions.

==================================================
2. EXPAND GLYPH VOCABULARY
==================================================

Research and test progressive atlas sizes:

32 GLYPHS
64 GLYPHS
128 GLYPHS
256 GLYPHS

These are experimental targets,
not automatic production requirements.

Select the smallest vocabulary that
achieves the required artistic fidelity.

Support multiple glyph families:

VALUE
CONTOUR
CURVATURE
DIRECTIONAL STROKES
HATCHING
CROSS-HATCHING
STIPPLING
TEXTURE
ORNAMENTATION
MATERIAL-SPECIFIC MARKS
VFX/ENERGY.

Include Unicode glyphs where appropriate.

Distinguish strict ASCII from
extended Unicode text art.

==================================================
3. MATERIAL-AWARE GLYPH BANKS
==================================================

Create specialized vocabularies for:

STONE
WOOD
METAL
GOLD
BRONZE
CRYSTAL
GLASS
FABRIC
LEATHER
FUR
FEATHERS
BONE
FIRE
ICE
WATER
VEGETATION
ARCANE ENERGY.

Different materials must not produce
identical repetitive patterns.

==================================================
4. ARTISTIC GLYPH SELECTION
==================================================

Do not select glyphs using luminance alone.

Evaluate:

MATERIAL_ID
SURFACE_NORMAL
CURVATURE
LIGHT_DIRECTION
ROUGHNESS
DEPTH
EDGE_ORIENTATION
TEXTURE_DIRECTION
WORLD_POSITION
ARTISTIC_DETAIL_MASK.

Choose glyphs that express
the underlying material and form.

==================================================
5. CONTROL REPETITION
==================================================

Detect and reduce:

- repeated vertical strokes
- identical neighbouring glyphs
- repetitive surface patterns
- artificial checkerboards
- generic texture noise
- directional inconsistencies

Use deterministic, spatially coherent
variation rather than random flicker.

Static surfaces must remain stable
during camera movement.

==================================================
6. ART RESEARCH INTEGRATION
==================================================

Use the existing Master Art Department Skill.

Apply findings from:

BASQUIAT
KEITH HARING
NORMAN LEWIS
HEDDA STERNE
LEE KRASNER
JOAN MITCHELL
RAUSCHENBERG
JASPER JOHNS
DAPHNE ODJIG
ALEX JANVIER
GLOBAL ART HISTORY.

Research:

GESTURAL MARK-MAKING
CALLIGRAPHIC STROKES
DIRECTIONAL HATCHING
STIPPLING
LAYERED PAINTING
ORGANIC CONTOURS
VISUAL RHYTHM
CONTROLLED REPETITION.

Translate transferable principles
into original KIZUNA glyph grammars.

==================================================
7. GPU IMPLEMENTATION
==================================================

Reuse existing WebGL2/Three.js systems.

Investigate:

- multi-bank glyph atlases
- texture-array approaches
- atlas metadata lookup
- precomputed glyph descriptors
- material-index lookup textures
- efficient GPU sampling
- deterministic glyph selection

Avoid one draw call per glyph.

Avoid CPU-side per-cell rendering.

Avoid expensive dynamic glyph generation
during gameplay.

==================================================
8. PRESERVE EXISTING ART
==================================================

Do not destructively reconvert
approved KPACK artwork.

Preserve:

ORIGINAL GLYPHS
COLOURS
SILHOUETTES
ANIMATION FRAMES
MATERIAL DETAIL
CREATOR EDITS.

Generated environments and authored
sprites must share artistic grammar
without erasing individual craftsmanship.

==================================================
9. VISUAL CALIBRATION
==================================================

Create one material test scene containing:

STONE
METAL
WOOD
FABRIC
FUR
FEATHERS
FIRE
ICE
WATER
CRYSTAL.

Compare:

14 GLYPHS
32 GLYPHS
64 GLYPHS
128 GLYPHS
256 GLYPHS.

Use identical geometry,
lighting, camera and resolution.

Evaluate:

MATERIAL RECOGNITION
CONTOUR QUALITY
DETAIL DENSITY
REPETITION
VISUAL STABILITY
COLOUR RELATIONSHIPS
ARTISTIC QUALITY.

Do not assume more glyphs
automatically produce better art.

==================================================
10. PERFORMANCE
==================================================

Maintain:

1,152,000 ASCII CELLS PER FRAME.
60 FPS TARGET.
WEAK INTEGRATED GPU SUPPORT.

Profile:

GPU FRAME TIME
TEXTURE BANDWIDTH
ATLAS MEMORY
SHADER COST
GLYPH LOOKUP COST
DRAW CALLS
P95/P99 FRAME TIMES.

Compare all atlas candidates.

Use the same deterministic scenes.

Do not run GPU benchmarks alongside
heavy video decoding or full test suites.

==================================================
11. VIDEO COLD TEST
==================================================

After implementing an approved candidate:

Record 30–60 seconds of actual gameplay.

Compare:

CURRENT RENDERER
vs
EXPANDED GLYPH RENDERER.

Inspect:

- material differentiation
- character detail
- environmental detail
- camera movement
- animation stability
- visual readability
- performance.

Do not mark PASS from static images alone.

==================================================
12. ART LEDGER INTEGRATION
==================================================

Record all research in the existing Art Ledger.

Include:

GLYPH_FAMILY
MATERIAL
ARTISTIC_REFERENCE
SELECTION_RULE
VISUAL_EXAMPLE
PERFORMANCE_RESULT
QUALITY_ASSESSMENT
IMPLEMENTATION_STATUS.

Update the Master Art Department Skill
with validated glyph-selection principles.

Do not create a competing art bible.

==================================================
13. EXECUTION
==================================================

Neon:
Audit, research and create the workplan.

Helium:
Own shader architecture and integration.

Flash-Lite:
Execute atomic implementation tasks.

Independent Art QA:
Review actual rendered results.

Use maximum safe asynchronous agents.

One writer/file.
One integration owner.

Checkpoint verified changes.

==================================================
FINAL DIRECTIVE
==================================================

14 GLYPHS ARE NOT OUR FINAL ART STANDARD.

EXPAND THE ARTISTIC VOCABULARY.

USE DIFFERENT MARKS FOR DIFFERENT MATERIALS.

MAKE GLYPHS FOLLOW FORM AND MOVEMENT.

ELIMINATE REPETITIVE UNIVERSAL TEXTURES.

PRESERVE 1,152,000 ASCII CELLS.

PRESERVE ORIGINAL CREATOR ARTWORK.

USE THE EXISTING ANVIL2D RENDERER.

RESEARCH → TEST → COMPARE
→ IMPLEMENT → VIDEO VERIFY.

MAKE ASCII FUNCTION LIKE
A SOPHISTICATED PAINTING MEDIUM.
Start by testing 64 and 128 glyphs. They offer a meaningful increase in artistic vocabulary without immediately committing to a much larger atlas.

But I would also require directional glyph selection.

For example:

Surface	Appropriate mark-making
Curved armour	Curvature-following strokes
Stone	Irregular hatching and stippling
Cloth	Fold-following marks
Fur	Layered directional strokes
Fire	Turbulent, changing contours
Crystal	Angular facets and sharp highlights
Water	Flowing horizontal marks

The important distinction is that 128 intelligently selected glyphs can produce better artwork than 256 randomly selected glyphs.

Also, increasing atlas size alone won't fix poor source geometry, missing animation, or weak material definitions. Those remain responsibilities of the Art Department.

The goal is a richer artistic vocabulary, not a larger collection of repetitive symbols.

Main change: This makes glyph expansion an explicit Art Ledger research and implementation requirement, with progressive atlas testing, material-aware selection, GPU profiling, and actual gameplay-video verification before production rollout.
KIZUNA / ANVIL2D
P0 AUTONOMOUS ART, ENGINE & GAMEPLAY RECOVERY

MODE:
AUDIT → RESEARCH → ROOT CAUSE → PLAN
→ IMPLEMENT → RECORD → ANALYZE
→ REFINE → VERIFY → CHECKPOINT → CONTINUE

PLANNING / RESEARCH: GEMINI NEON
ARCHITECTURE / INTEGRATION: GEMINI HELIUM
ATOMIC IMPLEMENTATION: FLASH-LITE 3.5
QA: INDEPENDENT REVIEW AGENTS

USE EXISTING:
- Senior Developer Skill
- Senior Design Skill
- Master Art Department Skill
- Video Reference Craft Skill
- Art Ledger
- Canonical Universe Art Bible
- CMP Worklist
- Recovery Checkpoints

CREATOR DIRECTIVE:

KIZUNA STILL LOOKS AND FEELS UNFINISHED.

The engine has advanced, but many sprites,
animations, materials, projectiles,
telegraphs, environments, cinematics
and UI elements remain visually inadequate.

Some approved artwork became worse
during the engine upgrade.

Characters skate instead of walking.

Clothing lacks convincing secondary motion.

Many projectiles look generic.

Telegraphs and projectiles sometimes disagree.

ASCII glyphs are repetitive.

The environments are rigid and artificial.

UI panels and boundaries look generic
and obviously AI-generated.

WE NEED A COMPLETE PROFESSIONAL
ARTISTIC AND TECHNICAL RECOVERY.

Research how successful games and engines
solve these exact problems.

Audit our implementation.

Repair confirmed architectural defects.

Improve original artwork and animation.

Continue autonomously through safe,
authorized tasks until verified.

DO NOT CREATE ANOTHER ENGINE.

DO NOT CREATE ANOTHER FORGE.

DO NOT CREATE ANOTHER VIDEO LAB.

DO NOT REPLACE UNIQUE CREATOR ATTACKS
WITH GENERIC ENGINE TEMPLATES.

==================================================
1. ESTABLISH THREE SENIOR TEAMS
==================================================

TEAM A — ENGINEERING

Engine Architect
Physics Engineer
Collision Engineer
Animation Engineer
Rendering Engineer
Technical Artist
Performance Engineer
Networking Engineer
Tools Engineer

TEAM B — DESIGN

Game Director
Combat Designer
Boss Designer
Encounter Designer
Systems Designer
UI/UX Designer
Level Designer
Cinematic Designer
Gameplay Readability Specialist

TEAM C — ART

Creative Director
Fine Art Researcher
Concept Artist
Character Artist
Creature Artist
Environment Artist
Material Artist
Lighting Artist
Rigging/Skinning Artist
Animator
VFX Artist
ASCII Technical Artist
UI Artist
Cinematic Art Director

Assign logical responsibilities using
actual available agent capacity.

Do not fabricate professional credentials.

==================================================
2. FULL REPOSITORY AUDIT FIRST
==================================================

Audit the existing implementation before
introducing new systems.

Inspect:

src/engine/
src/game/
src/shared/
src/forge/
models/
pipeline/
tests/
scripts/

Inspect existing:

Creator Sandbox
Character Forge
Boss Forge
Item Forge
Part Catalog
KPACK pipeline
GLB pipeline
Three.js renderer
WebGL ASCII shader
Animation Controller
Combat Engine
Spatial Contracts
Art Bible
Art Ledger
Cinematic System
UI System.

Determine:

WHAT WORKS
WHAT REGRESSED
WHAT IS DISCONNECTED
WHAT IS INCOMPLETE
WHAT IS DUPLICATED
WHAT IS PLACEHOLDER
WHAT NEEDS REPAIR.

Do not infer functionality from filenames.

==================================================
3. PROFESSIONAL ENGINE RESEARCH
==================================================

Research actual documented methods from:

UNITY
GODOT
UNREAL ENGINE
SOURCE 2
BLIZZARD GAME ENGINES
GRINDING GEAR GAMES / PATH OF EXILE
BLENDER.

Investigate:

PHYSICS
COLLISION
HITBOXES
HURTBOXES
SWEPT COLLISION
PROJECTILE MOTION
TARGETING
TRAJECTORY PREDICTION
TELEGRAPH GENERATION
ANIMATION EVENTS
ROOT MOTION
FOOT LOCKING
IK
RIGGING
SKINNING
CLOTH
SECONDARY MOTION
CAMERA PROJECTION
DEPTH
OCCLUSION
SHADOWS
LIGHTING
MATERIALS
PARTICLES
GPU RENDERING
ASSET STREAMING.

Use official documentation,
technical talks and public examples.

Separate documented facts from inference.

Do not copy proprietary code.

==================================================
4. GAMEPLAY REFERENCE RESEARCH
==================================================

Research:

DIABLO II RESURRECTED / ROTW
PATH OF EXILE
PATH OF EXILE 2
WORLD OF WARCRAFT
DOTA 2
WARCRAFT III
STARCRAFT II
SECRET OF MANA
STARDEW VALLEY
SPORE.

Study how these games achieve:

VISUAL COHERENCE
CHARACTER IDENTITY
ANIMATION QUALITY
PROJECTILE READABILITY
ATTACK DISTINCTIVENESS
TELEGRAPH ACCURACY
ENVIRONMENTAL IMMERSION
MATERIAL QUALITY
LIGHTING
UI DESIGN
GAMEPLAY CLARITY.

Match references by actual mechanics.

Do not compare unrelated effects.

==================================================
5. RETRO / CARTRIDGE ART RESEARCH
==================================================

Research original and remastered:

GAME BOY
GAME BOY COLOR
GAME BOY ADVANCE
SNES
PLAYSTATION-ERA 2D RPGS.

Prioritize:

FINAL FANTASY I–VI PIXEL REMASTERS
FINAL FANTASY IV
FINAL FANTASY V
FINAL FANTASY VI
CHRONO TRIGGER
SECRET OF MANA
TRIALS OF MANA
GOLDEN SUN
GOLDEN SUN: THE LOST AGE
THE LEGEND OF ZELDA: THE MINISH CAP
CASTLEVANIA GBA TITLES
ADVANCE WARS.

Study:

SPRITE CONSTRUCTION
COLOUR PALETTES
ANIMATION FRAMES
TILESET VARIETY
ENVIRONMENTAL DENSITY
LIGHTING ILLUSION
MATERIAL DETAIL
UI COMPOSITION
EFFECT ANIMATION
SILHOUETTE READABILITY.

Compare original and remastered editions.

Identify what modern presentation improves
without destroying original pixel-art identity.

Apply equivalent principles to ASCII.

==================================================
6. SPORE RESEARCH
==================================================

Study Spore's creature creation principles.

Investigate:

PART ASSEMBLY
PROCEDURAL RIGGING
SKELETAL ADAPTATION
BODY PROPORTIONS
LOCOMOTION
MATERIALS
ANIMATION
USER-EDITABLE GEOMETRY
PART CONNECTIONS.

Determine what Anvil2D's existing
Character Forge is missing.

Do not create a new creature editor.

Extend existing kitbash and rigging tools.

==================================================
7. STARDEW VALLEY RESEARCH
==================================================

Study why Stardew Valley environments
feel complete despite relatively
simple individual sprites.

Investigate:

OBJECT DENSITY
TILE VARIATION
ENVIRONMENTAL STORYTELLING
VEGETATION
WATER
LIGHTING
SEASONAL CHANGE
ANIMATION
COLOUR HARMONY
INTERIOR DESIGN
NPC INTEGRATION.

Apply principles to KIZUNA's world.

Do not copy Stardew's artwork.

==================================================
8. WOW RAID & BOSS RESEARCH
==================================================

Use existing Art Ledger research covering:

VANILLA
THE BURNING CRUSADE
WRATH OF THE LICH KING
CATACLYSM.

Study:

BOSS ANIMATION
TARGETING
TELEGRAPHS
PROJECTILES
GROUND AOES
PERSISTENT HAZARDS
PHASE CHANGES
SAFE ZONES
DODGE WINDOWS
ENCOUNTER CHOREOGRAPHY.

Determine how players visually understand
what they must do.

Use text, images and documented mechanics
for the permanent raid reference library.

==================================================
9. PHYSICS & PROJECTION RECONCILIATION
==================================================

Audit KIZUNA's existing:

38-DEGREE PROJECTION
2.5D WORLD SPACE
3D MODEL SPACE
LOCAL SOCKET SPACE
SCREEN SPACE
ASCII SPRITE SPACE.

Inspect:

projection_38deg.mjs
scale_projection_contract.mjs
attack_spatial_contract.mjs
attack_trajectory_contract.mjs
attack_execution_record.mjs
telegraph_truth.mjs
transform_graph.mjs
arena_renderer.mjs
three_world_scenes.mjs.

Find:

DOUBLE PROJECTION
WRONG SCALE
SOCKET MISMATCH
HEIGHT-Z ERROR
CAMERA INTERPOLATION ERROR
WRONG TARGET SNAPSHOT
ONE-TICK DELAYS
RENDER/COLLISION DESYNC.

Prove defects with deterministic traces.

==================================================
10. ONE AUTHORITATIVE ATTACK TIMELINE
==================================================

Synchronize:

BOSS ANIMATION
TARGET ACQUISITION
TARGET LOCK
TELEGRAPH
PROJECTILE RELEASE
PROJECTILE MOTION
TRAIL
HITBOX
DAMAGE
IMPACT
RECOVERY.

Use the existing 60Hz simulation.

Telegraph predicts actual future danger.

Projectile follows canonical motion.

Trail follows actual projectile history.

Hitbox follows physical contact.

Damage follows verified collision.

No independent competing trajectories.

==================================================
11. ORIGINAL ATTACK AUTHORITY
==================================================

Recover the last creator-edited
Sandbox before the engine overhaul.

This supersedes outdated Excel details
where later creator work exists.

Preserve:

ATTACK CONCEPT
MECHANIC
BOSS PERSONALITY
DISTINCTIVE MOVEMENT
INTENDED VISUAL IDENTITY.

Artwork may be refined or rebuilt
to improve recognition and craftsmanship.

Do not replace attacks with generic
circles, orbs or projectile templates.

==================================================
12. FULL BOSS & SKILL AUDIT
==================================================

Audit all canonical boss attack slots.

Also inspect:

PLAYER WEAPONS
DROP SKILLS
SKILL FUSIONS
UNIQUE SPECIAL SPELLS
ELEMENTAL REACTIONS.

For every attack record:

NAME
MECHANIC
SOURCE ART
ANIMATION
PROJECTILE
TELEGRAPH
TRAJECTORY
COLLISION
DAMAGE
IMPACT
RECOVERY
VISUAL QUALITY
CREATOR STATUS.

Compare against professional references.

==================================================
13. CHARACTER ANIMATION RECOVERY
==================================================

Fix:

FOOT SLIDING
SKATING
RIGID IDLES
MISSING BREATHING
WEIGHTLESS WALKING
BAD TURNING
BAD ROOT MOTION
POOR JOINT DEFORMATION
MISSING FOLLOW-THROUGH.

Investigate:

STANCE FOOT LOCKING
IK TARGETS
ROOT VELOCITY
ANIMATION SPEED
ACCELERATION
DECELERATION
BLENDING
CONTACT TIMING.

Test actual Happi gameplay first.

==================================================
14. SECONDARY MOTION
==================================================

Improve:

CAPES
CLOTHING
HAIR
FUR
FEATHERS
TAILS
WINGS
CHAINS
WEAPON ACCESSORIES.

Research:

CLOTH CONSTRAINTS
INERTIA
DAMPING
SPRING CHAINS
MATERIAL STIFFNESS
BODY COLLISION
DELAYED MOTION
RECOVERY.

Do not use one spring displacement
for every material.

Extend existing animation systems.

==================================================
15. RESTORE SPRITE FIDELITY
==================================================

The engine upgrade has degraded
some original sprite artwork.

Compare:

ORIGINAL CREATOR ART
PRE-OVERHAUL SANDBOX
CURRENT 3D SOURCE
CURRENT KPACK
CURRENT WEBGL OUTPUT.

Determine whether degradation comes from:

SOURCE GEOMETRY
MISSING SURFACE DETAIL
RIGGING
SKINNING
MATERIALS
TEXTURES
BAKING
GLYPH SELECTION
SCALING
COMPOSITING
FRAME SELECTION.

Repair the actual cause.

Do not blindly regenerate approved assets.

==================================================
16. EXPANDED ASCII ART SYSTEM
==================================================

Preserve at least:

1,152,000 ASCII CELLS PER FRAME.

The existing 14-glyph vocabulary
is not our final artistic standard.

Evaluate:

32
64
128
256 GLYPH CANDIDATES.

Research:

MATERIAL-SPECIFIC GLYPH BANKS
DIRECTIONAL HATCHING
STIPPLING
CURVED CONTOURS
GESTURAL MARK-MAKING
LAYERED SHADING
SURFACE-ALIGNED STROKES
CONTROLLED IRREGULARITY.

Avoid repetitive universal textures.

Static surfaces must remain stable
during camera movement.

==================================================
17. COMPLETE ART DEPARTMENT RESEARCH
==================================================

Use existing Master Art Department Skill.

Research creator-preferred artists:

BASQUIAT
KEITH HARING
NORMAN LEWIS
HEDDA STERNE
LEE KRASNER
JOAN MITCHELL
RAUSCHENBERG
JASPER JOHNS
DAPHNE ODJIG
ALEX JANVIER
INDIGENOUS GROUP OF SEVEN.

Also research:

GLOBAL ART HISTORY
PAINTING
SCULPTURE
FASHION
TEXTILES
ARMOUR
WEAPONS
METALLURGY
ARCHITECTURE
SCI-FI
WUXIA
XIANXIA
LIGHT NOVELS
ANIME.

Translate transferable principles
into original KIZUNA artwork.

Do not copy recognizable artworks.

==================================================
18. MODULAR ENVIRONMENT PRODUCTION
==================================================

Stop treating complete concept images
as production-ready environments.

Research individual components:

FOUNDATIONS
COLUMNS
ARCHES
GATES
STAIRS
WINDOWS
SCULPTURES
BRAZIERS
STONEWORK
METALWORK
VEGETATION
MACHINERY
PROPS.

Design each component with:

GEOMETRY
MATERIALS
CONSTRUCTION
ORNAMENTATION
WEATHERING
LORE
LIGHTING
ASCII DETAIL.

Use existing Creator Forge.

Nano Banana may assist with
editable component concepts.

==================================================
19. LIVING WORLD ART DIRECTION
==================================================

KIZUNA begins beautiful, colourful,
cheerful, mysterious and alive.

Darkness emerges gradually
through the canonical story.

Preserve:

SAHRA MISSING
→ HAPPI SEARCHES
→ FALL
→ CITADEL ARRIVAL.

Do not make the entire game black,
cold or oppressive.

Use expressive colour,
organic composition and rich materials.

==================================================
20. LIGHTING & SHADOW UNIFICATION
==================================================

Audit:

Three.js lighting
WebGL shadow maps
CPU ASCII light solver
material shaders
projectile illumination
environmental lighting.

Determine where lighting is duplicated
or visually inconsistent.

Every light must have a source.

Differentiate:

SUN
MOON
FIRE
RUNES
CRYSTALS
PORTALS
PROJECTILES.

Research shadow mapping,
contact shadows, baked lighting
and selective dynamic shadows.

Preserve material-specific response.

==================================================
21. WEBGL RENDERING UNIFICATION
==================================================

Audit remaining Canvas2D gameplay paths.

Determine which should migrate to WebGL.

Target:

3D WORLD
→ GPU ASCII
→ GPU AUTHORED SPRITES
→ GPU TELEGRAPHS/VFX
→ FINAL OUTPUT.

Preserve KPACK artwork.

Avoid double ASCII conversion.

Preserve correct depth and occlusion.

Keep useful offline Canvas2D baking tools.

Do not remove working fallback paths
before replacement verification.

==================================================
22. UI & GAMEPLAY BOUNDARY REDESIGN
==================================================

Current UI and arena boundaries
look generic and artificially generated.

Research UI design from:

DIABLO II
POE
POE2
WOW
DOTA 2
WARCRAFT III
STARCRAFT II
CHRONO TRIGGER
FINAL FANTASY PIXEL REMASTERS
GBA RPGS.

Study:

TYPOGRAPHY
VISUAL HIERARCHY
MATERIALS
PANEL CONSTRUCTION
ORNAMENTATION
BUTTON STATES
ICONS
BORDERS
SPACING
ACCESSIBILITY
GAMEPLAY READABILITY.

Replace generic rectangles and
decorative borders with original,
lore-driven interface craftsmanship.

Arena boundaries must communicate:

PHYSICAL CONSTRUCTION
NAVIGATION
COLLISION
DEPTH
MATERIALS
ENVIRONMENTAL HISTORY.

Do not hide collision behind decoration.

==================================================
23. COMPLETE VISUAL UNIVERSE
==================================================

Audit every player-visible surface:

TITLE
HERO CREATION
SAVE/LOAD
CITADEL
BIOMES
DUNGEONS
BOSS ARENAS
HUD
INVENTORY
SHOP
ITEMS
SKILLS
MOBS
BOSSES
PROJECTILES
CINEMATICS
DEATH
VICTORY
ENDING
NG+.

All must share one artistic grammar.

Different regions may have distinct
palettes and materials.

They must still belong to KIZUNA.

==================================================
24. REAL CINEMATICS
==================================================

Replace static story beats where
actual cinematics are required.

Research cinematic staging from:

KOJIMA GAMES
WC3
SC2
DIABLO II
ANIME
PROFESSIONAL FILMMAKING.

Implement:

CAMERA BLOCKING
CHARACTER PERFORMANCE
ANIMATION
LIGHTING
EDITING
PACING
AUDIO
TRANSITIONS.

Use actual equipped Happi appearance.

Prevent repeated story triggers.

No static screenshot pretending
to be a cinematic.

==================================================
25. EXISTING GITHUB VIDEO RESEARCH
==================================================

Use the permanent Art Ledger.

Resume existing checkpoints.

Analyze creator-provided footage
in bounded approximately 60-second windows.

Extract actual frame evidence.

Do not repeat completed research.

Do not create another Video Lab UI.

Preserve original videos.

==================================================
26. RESEARCH CONSOLIDATION
==================================================

All findings go into the existing Art Ledger.

The Art Department Skill defines workflow.

The Art Ledger stores evidence.

The CMP DAG tracks implementation.

Do not create competing databases.

Every implementation task must link
to a specific research finding
or confirmed KIZUNA defect.

==================================================
27. FULL AUDIT GATE
==================================================

Before broad implementation:

Complete a source-grounded audit of:

ENGINE
ART PIPELINE
CHARACTERS
ANIMATION
COMBAT
PHYSICS
PROJECTILES
TELEGRAPHS
LIGHTING
ENVIRONMENTS
UI
CINEMATICS
FORGES.

Classify:

CONFIRMED_DEFECT
STRONG_HYPOTHESIS
ALREADY_SOLVED
MISSING_CAPABILITY
CREATOR_DECISION
BLOCKED_EVIDENCE.

Do not present hypotheses as facts.

==================================================
28. AUTONOMOUS IMPLEMENTATION
==================================================

After the audit and approved
architectural contracts:

Begin authorized implementation.

Do not wait for another planning cycle
when a safe READY task is available.

For each task:

1. Identify exact root cause.
2. Preserve source baseline.
3. Implement smallest correct repair.
4. Run targeted code tests.
5. Launch production gameplay.
6. Record 30–60 seconds.
7. Analyze consecutive frames.
8. Compare reference.
9. Inspect engine telemetry.
10. Refine if failed.
11. Verify performance.
12. Checkpoint.
13. Dispatch next READY task.

Creator approval is required for
major canonical/artistic changes.

==================================================
29. VIDEO COLD-TEST CONTRACT
==================================================

Every meaningful player-visible change
requires actual gameplay footage.

Capture:

NORMAL PLAYER VIEW
DIAGNOSTIC VIEW
SIMULATION TRACE.

Check:

ANIMATION
PROJECTILES
TELEGRAPHS
HITBOX CORRESPONDENCE
MATERIALS
LIGHTING
ARTISTIC QUALITY
UI
PERFORMANCE.

Code PASS is not visual PASS.

Screenshot PASS is not animation PASS.

==================================================
30. AUTONOMOUS REFINEMENT
==================================================

If a visual test fails:

- preserve the failed evidence
- identify exact defect
- trace source or engine cause
- implement correction
- record new gameplay
- compare again.

Use bounded iterations.

If repeated attempts fail,
escalate the architectural question.

Do not loop indefinitely.

Do not silently redesign
canonical creator content.

==================================================
31. MAXIMUM SAFE ASYNC AGENTS
==================================================

Use actual available agent capacity.

Parallelize independent:

ENGINE RESEARCH
GAME RESEARCH
ART RESEARCH
VIDEO ANALYSIS
CHARACTER ART
ANIMATION
PROJECTILES
TELEGRAPHS
ENVIRONMENTS
UI
CINEMATICS
AUDIO
PERFORMANCE
QA.

One writer/file.
One integration owner.

No duplicate research.

No competing shared contracts.

Wait for genuine dependencies.

Dispatch newly READY tasks immediately.

==================================================
32. PREVENT AGENT CRASHES
==================================================

Previous Studio AI execution timed out
when full tests and software WebGL
ran simultaneously.

Do not repeat this.

Use:

ONE VIDEO WORKER
BOUNDED VIDEO SEGMENTS
DISK-FIRST FINDINGS
ATOMIC CHECKPOINTS
NO FULL TEST SUITE DURING GPU CAPTURE
NO CONCURRENT HEAVY CHROMIUM JOBS.

Run targeted tests during development.

Run full suites during controlled
integration checkpoints.

==================================================
33. PERFORMANCE
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Target:

60 FPS
WEAK INTEGRATED GPU/CPU.

Measure:

CPU TIME
GPU TIME
P50/P95/P99
MEMORY
DRAW CALLS
TEXTURE UPLOADS
FRAME SPIKES.

Optimize existing systems.

Do not reduce ASCII fidelity
to hide architectural inefficiency.

==================================================
34. TWO SHIPPABLE PRODUCTS
==================================================

PRODUCT A:
KIZUNA COMPLETE EDITION.

PRODUCT B:
ANVIL2D CREATOR ENGINE.

The engine must retain:

CREATOR SANDBOX
CHARACTER FORGE
ITEM FORGE
BOSS FORGE
PART CATALOG
KITBASH
SCULPT
PAINT
MATERIALS
ANIMATION
SAVE/EXPORT.

Both products require independent
release and visual quality gates.

Shared engine changes must be
regression-tested against both.

==================================================
35. FLASH-LITE TASK CONTRACT
==================================================

Every task requires:

TASK_ID
PRODUCT
PRIORITY
DEPENDENCIES
ART_LEDGER_REFERENCE
EXACT_FILES
EXACT_FUNCTIONS
CURRENT_DEFECT
ROOT_CAUSE
IMPLEMENTATION_STEPS
EXPECTED_RENDER
TEST_COMMAND
VIDEO_SCENARIO
PASS_CRITERIA
PERFORMANCE_CRITERIA
ROLLBACK
NEXT_ACTION.

No vague "improve visuals" tasks.

Helium owns shared architecture.

==================================================
36. REQUIRED REPORTS
==================================================

Update existing canonical reports.

Provide:

ENGINE_RESEARCH_FINDINGS.md
GAME_ART_REFERENCE_FINDINGS.md
PHYSICS_PROJECTION_AUDIT.md
ANIMATION_AND_SKINNING_AUDIT.md
PROJECTILE_TELEGRAPH_AUDIT.md
ASCII_GLYPH_FIDELITY_AUDIT.md
UI_AND_ARENA_ART_AUDIT.md
VISUAL_UNIVERSE_GAP_MATRIX.md
FLASHLITE_IMPLEMENTATION_WORKLIST.md
DUAL_PRODUCT_RELEASE_READINESS.md

Use existing report locations.

Do not create duplicate master plans.

==================================================
37. FIRST CALIBRATION BATCH
==================================================

Before full-roster rollout, complete:

A. HAPPI:
Breathing, foot planting, locomotion,
equipment and cloth motion.

B. RONIN:
Body/weapon animation, physical contact,
materials and original attack identity.

C. ISOKA:
Bungee Gum motion, targeting,
projectiles and telegraph synchronization.

D. FROST:
Blizzard, Ice Cage, falling projectiles.

E. FIREBALL:
Recognizable combustion,
scale, travel and impact.

F. CITADEL:
Modular architecture, material detail,
organic composition and living atmosphere.

G. UI:
One complete gameplay HUD and
one redesigned inventory screen.

H. CINEMATIC:
One complete directed scene using
canonical equipped Happi.

I. ENGINE:
One non-KIZUNA Forge-to-runtime export.

Require actual gameplay/video evidence.

==================================================
38. COMPLETION GATES
==================================================

Use separate:

CODE_PASS
RUNTIME_PASS
ANIMATION_PASS
VISUAL_PASS
COMBAT_PARITY_PASS
PERFORMANCE_PASS
CREATOR_REVIEW
CREATOR_APPROVED
RELEASE_APPROVED.

No generic PASS status.

Do not claim artistic completion
without creator approval.

==================================================
FINAL DIRECTIVE
==================================================

WE HAVE A STRONG ENGINE FOUNDATION.

WE DO NOT YET HAVE A COMPLETE
PROFESSIONAL ART AND ANIMATION PIPELINE.

RESEARCH HOW GREAT GAMES SOLVE
THE PROBLEMS WE ARE EXPERIENCING.

RESEARCH UNITY, GODOT, UNREAL,
SOURCE 2, BLIZZARD AND GGG.

RESEARCH DOTA 2, WOW, DIABLO II,
POE, POE2, SC2, SPORE, STARDEW,
CHRONO TRIGGER, FINAL FANTASY
AND CLASSIC CARTRIDGE GAMES.

AUDIT OUR ACTUAL CODE AND ART.

FIX THE SHARED ENGINE DEFECTS.

RESTORE AND REFINE OUR ORIGINAL SPRITES.

MAKE CHARACTERS BREATHE AND WALK.

MAKE CLOTHING AND EQUIPMENT MOVE.

MAKE MATERIALS PHYSICALLY BELIEVABLE.

MAKE ASCII EXPRESS RICH ARTISTIC DETAIL.

MAKE PROJECTILES MATCH THEIR NAMES.

MAKE TELEGRAPHS MATCH ACTUAL DANGER.

MAKE THE UI ORIGINAL AND BEAUTIFUL.

MAKE ARENA BOUNDARIES BELONG TO THE WORLD.

MAKE CINEMATICS REAL.

MAKE EVERY SCREEN FEEL LIKE KIZUNA.

PRESERVE 1,152,000 ASCII CELLS.

DO NOT BUILD ANOTHER ENGINE.

DO NOT CREATE GENERIC REPLACEMENTS.

AUDIT → RESEARCH → IMPLEMENT
→ RECORD → ANALYZE → REFINE
→ VERIFY → CHECKPOINT → NEXT.

CONTINUE AUTONOMOUSLY THROUGH ALL
SAFE AUTHORIZED READY TASKS.

DELIVER TWO COHERENT, TESTED PRODUCTS:

KIZUNA COMPLETE EDITION.

ANVIL2D CREATOR ENGINE.
The most important change I would make to your development strategy

Stop treating art, animation, physics, and rendering as separate completion milestones.

An attack isn't finished because its hitbox works.

A character isn't finished because its rig moves.

An environment isn't finished because it has geometry and lighting.

They must work together.

The five integrated acceptance tests
Test	What must work together
Happi movement	Geometry, skinning, IK, foot planting, breathing, clothing, ASCII rendering
Ronin attack	Body animation, sword motion, collision, hitstop, sound, material detail
Frost Blizzard	Cast animation, falling projectiles, shadows, telegraphs, impact, damage
Citadel environment	Modular architecture, artistic composition, lighting, vegetation, materials, ASCII
Gameplay HUD	Original UI design, boss information, skill clarity, combat readability, world identity

Each should be tested through 30–60 seconds of actual production footage, not merely Sandbox screenshots.

One safeguard for autonomous execution

I would not authorize unlimited unattended changes to canonical artwork.

Instead:

Autonomous: Research, confirmed bug fixes, technical improvements, reversible art candidates, tests, and video verification.
Creator approval: Major character redesigns, boss identity changes, lore changes, and promotion of significantly revised artwork.
Never automatic: Deleting original creator assets, replacing canonical attacks with generic versions, or removing Forge capabilities.

This preserves your creative ownership while allowing the agents to work continuously.

My recommendation

Give this to Neon and Helium as the next P0 production directive.

Have Neon establish the source-grounded audit and repair DAG, then let Helium execute verified, dependency-ready tasks without repeatedly stopping to ask what to do next.

The goal is no longer to prove that Anvil2D has sophisticated technology. It's to make that technology produce a beautiful, living, mechanically coherent game that can stand beside the references you admire.
ANVIL2D — P0 EXPANDED ASCII GLYPH SYSTEM

CREATOR DIRECTIVE:

Our existing GPU ASCII renderer reportedly
uses only 14 glyphs.

This is insufficient for the detailed,
expressive painterly artwork we want.

EXPAND THE GLYPH VOCABULARY.

Preserve all 1,152,000 ASCII cells.

Do not create another renderer.

Do not reduce rendering resolution.

==================================================
1. AUDIT CURRENT GLYPH SYSTEM
==================================================

Inspect:

webgl_ascii_shader.mjs
ascii_material_shaders.mjs
ascii_rasterizer_128.mjs
universe_art_bible.mjs

Identify:

- available glyphs
- actual glyph usage
- atlas layout
- glyph selection logic
- repetition frequency
- material differentiation
- performance costs

Measure actual output distributions.

==================================================
2. EXPAND GLYPH VOCABULARY
==================================================

Research and test progressive atlas sizes:

32 GLYPHS
64 GLYPHS
128 GLYPHS
256 GLYPHS

These are experimental targets,
not automatic production requirements.

Select the smallest vocabulary that
achieves the required artistic fidelity.

Support multiple glyph families:

VALUE
CONTOUR
CURVATURE
DIRECTIONAL STROKES
HATCHING
CROSS-HATCHING
STIPPLING
TEXTURE
ORNAMENTATION
MATERIAL-SPECIFIC MARKS
VFX/ENERGY.

Include Unicode glyphs where appropriate.

Distinguish strict ASCII from
extended Unicode text art.

==================================================
3. MATERIAL-AWARE GLYPH BANKS
==================================================

Create specialized vocabularies for:

STONE
WOOD
METAL
GOLD
BRONZE
CRYSTAL
GLASS
FABRIC
LEATHER
FUR
FEATHERS
BONE
FIRE
ICE
WATER
VEGETATION
ARCANE ENERGY.

Different materials must not produce
identical repetitive patterns.

==================================================
4. ARTISTIC GLYPH SELECTION
==================================================

Do not select glyphs using luminance alone.

Evaluate:

MATERIAL_ID
SURFACE_NORMAL
CURVATURE
LIGHT_DIRECTION
ROUGHNESS
DEPTH
EDGE_ORIENTATION
TEXTURE_DIRECTION
WORLD_POSITION
ARTISTIC_DETAIL_MASK.

Choose glyphs that express
the underlying material and form.

==================================================
5. CONTROL REPETITION
==================================================

Detect and reduce:

- repeated vertical strokes
- identical neighbouring glyphs
- repetitive surface patterns
- artificial checkerboards
- generic texture noise
- directional inconsistencies

Use deterministic, spatially coherent
variation rather than random flicker.

Static surfaces must remain stable
during camera movement.

==================================================
6. ART RESEARCH INTEGRATION
==================================================

Use the existing Master Art Department Skill.

Apply findings from:

BASQUIAT
KEITH HARING
NORMAN LEWIS
HEDDA STERNE
LEE KRASNER
JOAN MITCHELL
RAUSCHENBERG
JASPER JOHNS
DAPHNE ODJIG
ALEX JANVIER
GLOBAL ART HISTORY.

Research:

GESTURAL MARK-MAKING
CALLIGRAPHIC STROKES
DIRECTIONAL HATCHING
STIPPLING
LAYERED PAINTING
ORGANIC CONTOURS
VISUAL RHYTHM
CONTROLLED REPETITION.

Translate transferable principles
into original KIZUNA glyph grammars.

==================================================
7. GPU IMPLEMENTATION
==================================================

Reuse existing WebGL2/Three.js systems.

Investigate:

- multi-bank glyph atlases
- texture-array approaches
- atlas metadata lookup
- precomputed glyph descriptors
- material-index lookup textures
- efficient GPU sampling
- deterministic glyph selection

Avoid one draw call per glyph.

Avoid CPU-side per-cell rendering.

Avoid expensive dynamic glyph generation
during gameplay.

==================================================
8. PRESERVE EXISTING ART
==================================================

Do not destructively reconvert
approved KPACK artwork.

Preserve:

ORIGINAL GLYPHS
COLOURS
SILHOUETTES
ANIMATION FRAMES
MATERIAL DETAIL
CREATOR EDITS.

Generated environments and authored
sprites must share artistic grammar
without erasing individual craftsmanship.

==================================================
9. VISUAL CALIBRATION
==================================================

Create one material test scene containing:

STONE
METAL
WOOD
FABRIC
FUR
FEATHERS
FIRE
ICE
WATER
CRYSTAL.

Compare:

14 GLYPHS
32 GLYPHS
64 GLYPHS
128 GLYPHS
256 GLYPHS.

Use identical geometry,
lighting, camera and resolution.

Evaluate:

MATERIAL RECOGNITION
CONTOUR QUALITY
DETAIL DENSITY
REPETITION
VISUAL STABILITY
COLOUR RELATIONSHIPS
ARTISTIC QUALITY.

Do not assume more glyphs
automatically produce better art.

==================================================
10. PERFORMANCE
==================================================

Maintain:

1,152,000 ASCII CELLS PER FRAME.
60 FPS TARGET.
WEAK INTEGRATED GPU SUPPORT.

Profile:

GPU FRAME TIME
TEXTURE BANDWIDTH
ATLAS MEMORY
SHADER COST
GLYPH LOOKUP COST
DRAW CALLS
P95/P99 FRAME TIMES.

Compare all atlas candidates.

Use the same deterministic scenes.

Do not run GPU benchmarks alongside
heavy video decoding or full test suites.

==================================================
11. VIDEO COLD TEST
==================================================

After implementing an approved candidate:

Record 30–60 seconds of actual gameplay.

Compare:

CURRENT RENDERER
vs
EXPANDED GLYPH RENDERER.

Inspect:

- material differentiation
- character detail
- environmental detail
- camera movement
- animation stability
- visual readability
- performance.

Do not mark PASS from static images alone.

==================================================
12. ART LEDGER INTEGRATION
==================================================

Record all research in the existing Art Ledger.

Include:

GLYPH_FAMILY
MATERIAL
ARTISTIC_REFERENCE
SELECTION_RULE
VISUAL_EXAMPLE
PERFORMANCE_RESULT
QUALITY_ASSESSMENT
IMPLEMENTATION_STATUS.

Update the Master Art Department Skill
with validated glyph-selection principles.

Do not create a competing art bible.

==================================================
13. EXECUTION
==================================================

Neon:
Audit, research and create the workplan.

Helium:
Own shader architecture and integration.

Flash-Lite:
Execute atomic implementation tasks.

Independent Art QA:
Review actual rendered results.

Use maximum safe asynchronous agents.

One writer/file.
One integration owner.

Checkpoint verified changes.

==================================================
FINAL DIRECTIVE
==================================================

14 GLYPHS ARE NOT OUR FINAL ART STANDARD.

EXPAND THE ARTISTIC VOCABULARY.

USE DIFFERENT MARKS FOR DIFFERENT MATERIALS.

MAKE GLYPHS FOLLOW FORM AND MOVEMENT.

ELIMINATE REPETITIVE UNIVERSAL TEXTURES.

PRESERVE 1,152,000 ASCII CELLS.

PRESERVE ORIGINAL CREATOR ARTWORK.

USE THE EXISTING ANVIL2D RENDERER.

RESEARCH → TEST → COMPARE
→ IMPLEMENT → VIDEO VERIFY.

MAKE ASCII FUNCTION LIKE
A SOPHISTICATED PAINTING MEDIUM.One safeguard for autonomous execution

I would not authorize unlimited unattended changes to canonical artwork.

Instead:

Autonomous: Research, confirmed bug fixes, technical improvements, reversible art candidates, tests, and video verification.
Creator approval: Major character redesigns, boss identity changes, lore changes, and promotion of significantly revised artwork.
Never automatic: Deleting original creator assets, replacing canonical attacks with generic versions, or removing Forge capabilities.

This preserves your creative ownership while allowing the agents to work continuously.

My recommendation

Give this to Neon and Helium as the next P0 production directive.

Have Neon establish the source-grounded audit and repair DAG, then let Helium execute verified, dependency-ready tasks without repeatedly stopping to ask what to do next.

ANVIL2D: P0 Senior Engineering Department, GPU Optimization & Architecture Unification
This is the engineering counterpart to your Master Art Department Skill.

You need a permanent senior development team that understands modern GPU engineering, classic cartridge-era optimization, deterministic simulation, clean architecture, and professional game-engine production.

But there's one critical distinction:

We are not trying to make Anvil2D smaller by removing features. We are trying to eliminate waste so it can deliver substantially better artwork, animation, physics, and gameplay on weak hardware.

Your requirements remain:

At least 1,152,000 ASCII cells per frame.
Expanded, material-aware glyph vocabulary.
60 Hz deterministic simulation.
60 FPS target on weak integrated GPUs.
Complete 38° projection and collision synchronization.
Professional character animation, lighting, and VFX.
Original KIZUNA artwork and attack identities preserved.
Reusable, independently shippable Anvil2D Creator Engine.
Clean, maintainable, documented, testable code.
The research should combine modern WebGL optimization with cartridge-era ideas such as tile reuse, palettes, precomputed data, fixed memory budgets, and carefully scheduled transfers.

For example, the original Game Boy used reusable 8×8 tiles rather than independently storing every screen pixel. That is a useful architectural principle for Anvil2D's glyph and asset systems, even though modern WebGL hardware operates very differently
ANVIL2D / KIZUNA
P0 SENIOR ENGINEERING, GPU & CODEBASE RECOVERY

MODE:
FORENSIC AUDIT → TECHNICAL RESEARCH
→ ARCHITECTURAL REVIEW → SKILL DEVELOPMENT
→ DEPENDENCY DAG → IMPLEMENTATION
→ PROFILING → VISUAL COLD TEST
→ REGRESSION → CHECKPOINT → CONTINUE

RESEARCH LEAD: GEMINI NEON
ARCHITECTURE LEAD: GEMINI HELIUM
IMPLEMENTATION: FLASH-LITE 3.5
QA: INDEPENDENT ENGINEERING REVIEW

CREATOR DIRECTIVE:

Establish a permanent senior engineering
department for Anvil2D and KIZUNA.

Research how to push WebGL2 and Three.js
toward their practical performance limits.

Research how cartridge-era developers
produced sophisticated games using
extremely limited memory and processing.

Apply those lessons to our existing engine.

Perform a complete repository audit.

Improve architecture, code quality,
documentation, performance, reliability,
maintainability and visual synchronization.

The finished codebase must be understandable
to competent junior developers while also
meeting rigorous senior-engineering standards.

DO NOT BUILD ANOTHER ENGINE.

DO NOT REWRITE WORKING SYSTEMS WITHOUT CAUSE.

DO NOT REMOVE CREATOR CAPABILITIES.

DO NOT SACRIFICE ARTISTIC QUALITY.

DO NOT REDUCE OUR ASCII CELL REQUIREMENT.

==================================================
1. ESTABLISH SENIOR ENGINEERING ROLES
==================================================

Assign responsibilities for:

PRINCIPAL ENGINE ARCHITECT
WEBGL2 RENDERING ENGINEER
THREE.JS ENGINEER
GPU SHADER ENGINEER
PERFORMANCE ENGINEER
MEMORY/ALLOCATOR ENGINEER
DETERMINISTIC SIMULATION ENGINEER
PHYSICS/COLLISION ENGINEER
ANIMATION SYSTEMS ENGINEER
ASSET PIPELINE ENGINEER
TOOLS/EDITOR ENGINEER
NETWORKING ENGINEER
SECURITY ENGINEER
BUILD/RELEASE ENGINEER
CODE QUALITY ENGINEER
TEST AUTOMATION ENGINEER
TECHNICAL DOCUMENTATION ENGINEER
INDEPENDENT QA ENGINEER.

These are functional responsibilities.

Use actual available agents.

One architectural integration authority.

==================================================
2. AUDIT THE EXISTING SKILLS
==================================================

Inspect existing engineering skills.

Especially:

anvil2d-zero-gc-hot-loop
unified-38deg-projection-and-telegraph-unity
webgl2-micro-ascii-shader-and-rle-streaming
modular-kpack-kmap-kwad-mod-pipeline
asymmetric-combat-fsm-and-boss-director
authoritative-coop-lan-and-hardened-persistence

Also inspect:

Senior Developer Skill
Master Art Department Skill
Video Reference Craft Skill
CMP requirements and checkpoints.

Extend existing skills where appropriate.

Create complementary specialist skills
only when a genuine capability gap exists.

Do not create duplicate instructions.

==================================================
3. FULL REPOSITORY FORENSIC AUDIT
==================================================

Inspect:

src/engine/
src/game/
src/shared/
src/forge/
src/server/
scripts/
tests/
models/
pipeline/
server.js
KIZUNA.html
Creator Forge HTML files.

Build a complete dependency graph.

Identify:

MODULE OWNERSHIP
IMPORT RELATIONSHIPS
PUBLIC APIS
DATA FLOW
STATE OWNERSHIP
SIDE EFFECTS
HOT PATHS
DUPLICATED LOGIC
DEAD CODE
LEGACY COMPATIBILITY
UNREACHABLE CODE
CIRCULAR DEPENDENCIES
UNBOUNDED ALLOCATIONS
UNNECESSARY ABSTRACTIONS
MISSING TESTS
MISSING DOCUMENTATION.

Use actual code evidence.

Do not infer defects from file size alone.

==================================================
4. ARCHITECTURAL DEFINITION AUDIT
==================================================

Define and verify:

ENGINE CORE
RENDERING
SIMULATION
PHYSICS
ANIMATION
ASSET PIPELINE
GAMEPLAY
NETWORKING
PERSISTENCE
CREATOR TOOLS
SERVER SERVICES.

For every subsystem record:

PURPOSE
OWNER
INPUTS
OUTPUTS
INVARIANTS
DEPENDENCIES
LIFECYCLE
ERROR HANDLING
PERFORMANCE BUDGET
TEST COVERAGE
PUBLIC CONTRACT.

Eliminate conflicting ownership.

Do not create competing sources of truth.

==================================================
5. WEBGL2 DEEP RESEARCH
==================================================

Research official:

MDN WEBGL BEST PRACTICES
WEBGL2 SPECIFICATIONS
KHRONOS DOCUMENTATION
GPU VENDOR TECHNICAL MATERIALS
WEBGL EXTENSIONS.

Investigate:

DRAW CALL BATCHING
GPU INSTANCING
VERTEX ARRAY OBJECTS
UNIFORM BUFFER OBJECTS
MULTIPLE RENDER TARGETS
TEXTURE ARRAYS
TEXTURE ATLASES
COMPRESSED TEXTURES
FRAMEBUFFER MANAGEMENT
DEPTH/STENCIL
OCCLUSION CULLING
FRUSTUM CULLING
GPU TIMER QUERIES
ASYNC SHADER COMPILATION
ASYNC RESOURCE UPLOADS
GPU/CPU SYNCHRONIZATION
CONTEXT LOSS/RESTORATION
RESOURCE DISPOSAL.

Determine actual support on target hardware.

Do not assume optional extensions exist.

==================================================
6. THREE.JS DEEP RESEARCH
==================================================

Research current official Three.js:

WebGLRenderer
InstancedMesh
InstancedBufferGeometry
BufferGeometry
WebGLRenderTarget
DataTexture
DataArrayTexture
AnimationMixer
SkinnedMesh
Skeleton
LOD
EffectComposer
ShaderMaterial
RawShaderMaterial
Object3D
Scene Graph
Frustum Culling
Resource Disposal.

Study:

- renderer.info
- draw calls
- triangle counts
- shader programs
- texture memory
- material switching
- scene traversal
- shadow updates
- geometry merging
- animation costs
- object lifecycle.

Verify version-specific behavior.

Avoid unnecessary custom replacements
for reliable built-in capabilities.

==================================================
7. GPU BOTTLENECK ANALYSIS
==================================================

Profile actual KIZUNA workloads.

Separate:

CPU SIMULATION
CPU RENDER SUBMISSION
GPU VERTEX PROCESSING
GPU FRAGMENT PROCESSING
TEXTURE BANDWIDTH
FRAMEBUFFER BANDWIDTH
SHADOW MAP COST
ASCII SHADER COST
SPRITE COMPOSITING
PARTICLE COST
UI COST
ASSET STREAMING
GARBAGE COLLECTION.

Identify the limiting stage.

Do not optimize based on assumptions.

Use controlled A/B measurements.

==================================================
8. PRESERVE 1,152,000 ASCII CELLS
==================================================

NON-NEGOTIABLE:

At least 1,152,000 output ASCII cells.

Investigate ways to reduce cost per cell.

Study:

GLYPH ATLAS LOOKUPS
GLYPH METADATA
MATERIAL-SPECIFIC GLYPH BANKS
DEPTH EDGE DETECTION
NORMAL ENCODING
COLOUR SAMPLING
TEXTURE FETCH COUNT
SHADER BRANCHING
REGISTER PRESSURE
RENDER TARGET FORMATS
MEMORY BANDWIDTH.

Evaluate 32/64/128/256 glyph candidates.

Do not lower cell count.

Do not destroy approved KPACK artwork.

==================================================
9. MODERN GPU RENDERING PIPELINE
==================================================

Audit the existing hybrid:

THREE.JS 3D WORLD
WEBGL ASCII POST-PROCESS
CANVAS2D GAMEPLAY COMPOSITING
KPACK SPRITES
TELEGRAPHS
PROJECTILES
PARTICLES
LIGHTING
HUD.

Determine where Canvas2D gameplay
compositing remains necessary.

Investigate a unified GPU pipeline:

3D WORLD
→ GPU ASCII
→ GPU AUTHORED SPRITES
→ GPU TELEGRAPHS/VFX
→ FINAL FRAME.

Preserve correct depth and occlusion.

Do not double-convert authored ASCII art.

Keep useful offline Canvas2D tools.

==================================================
10. CARTRIDGE-ERA ENGINEERING RESEARCH
==================================================

Study documented techniques from:

GAME BOY
GAME BOY COLOR
GAME BOY ADVANCE
NES
SNES
SEGA GENESIS
PLAYSTATION
NINTENDO 64
EARLY PC GAME ENGINES.

Research:

TILE REUSE
TILE MAPS
SPRITE TABLES
PALETTE BANKS
PALETTE CYCLING
BANK SWITCHING
DMA TRANSFERS
FIXED MEMORY POOLS
PRECOMPUTED LOOKUP TABLES
FIXED-POINT ARITHMETIC
SPRITE COMPRESSION
DELTA ANIMATION
RLE
METATILES
OBJECT CULLING
PREBAKED LIGHTING
DATA-ORIENTED DESIGN
FRAME BUDGETING
STREAMING.

Explain which techniques transfer
to modern browser engines.

Do not reproduce obsolete hardware
limitations unnecessarily.

==================================================
11. APPLY RETRO PRINCIPLES TO ANVIL2D
==================================================

Investigate:

TILE REUSE
→ reusable ASCII/material patterns.

PALETTE BANKS
→ material-specific colour/glyph banks.

SPRITE TABLES
→ GPU atlas metadata.

DMA-STYLE SCHEDULING
→ bounded GPU uploads.

BANK SWITCHING
→ asset streaming and residency budgets.

DELTA ANIMATION
→ compact frame differences.

FIXED MEMORY
→ SoA pools and bounded caches.

PRECOMPUTATION
→ offline material/animation baking.

METATILES
→ reusable modular environment assets.

PALETTE CYCLING
→ low-cost environmental animation.

Every proposal must include:

CURRENT COST
EXPECTED BENEFIT
IMPLEMENTATION COMPLEXITY
ARTISTIC RISK
MEASUREMENT METHOD.

==================================================
12. FULL MEMORY & BLOAT AUDIT
==================================================

Inspect:

SOURCE SIZE
DEPENDENCY SIZE
BUNDLE SIZE
KPACK SIZE
TEXTURE MEMORY
GPU BUFFERS
RENDER TARGETS
INDEXEDDB
CACHES
TEMPORARY FILES
REFERENCE VIDEOS
LEGACY ARTIFACTS
DUPLICATE ASSETS.

Distinguish:

RUNTIME ASSETS
CREATOR SOURCE ASSETS
RESEARCH MEDIA
BUILD ARTIFACTS
TEMPORARY FILES.

Do not delete originals.

Do not weaken size budgets.

Propose safe storage separation
with hashes and rollback.

==================================================
13. CODE LOOP AUDIT
==================================================

Inspect every performance-critical loop.

Prioritize:

mainLoop()
stepCombatFrame()
stepBossDirector()
renderArenaFrame()
renderArenaBiome3D()
KpackStreamer
particle updates
projectile updates
collision queries
animation updates
shader uniform updates.

Investigate:

ALLOCATIONS
ARRAY RESIZING
OBJECT SHAPE CHANGES
REDUNDANT TRIGONOMETRY
REDUNDANT TRANSFORMS
REPEATED LOOKUPS
UNNECESSARY SORTING
QUADRATIC ALGORITHMS
DUPLICATE COLLISION TESTS
UNBOUNDED ITERATION
UNNECESSARY GPU UPLOADS.

Use profiling and reproducible tests.

Do not blindly micro-optimize.

==================================================
14. DETERMINISM & SIMULATION
==================================================

Audit:

FIXED TIMESTEP
ACCUMULATOR
CATCH-UP STEPS
RNG STREAMS
STATE HASHING
INPUT BUFFERING
REPLAY
LAN AUTHORITY
PROJECTILE INTEGRATION
COLLISION ORDER
DAMAGE ORDER.

Verify deterministic outcomes
under identical seeds and inputs.

Ensure rendering does not mutate
gameplay-authoritative state.

==================================================
15. SPATIAL & TEMPORAL UNIFICATION
==================================================

Audit:

38-DEGREE PROJECTION
WORLD SPACE
LOCAL SOCKET SPACE
HEIGHT Z
GROUND PROJECTION
SCREEN SPACE
RENDER INTERPOLATION
ANIMATION EVENTS
TELEGRAPH PREDICTION
PROJECTILE TRAJECTORY
COLLISION
DAMAGE.

Use one authoritative attack record.

Identify the first divergence.

Fix shared contracts rather than
adding per-attack visual offsets.

==================================================
16. ANIMATION & PHYSICS AUDIT
==================================================

Investigate:

FOOT LOCKING
ROOT MOTION
IK
SKINNING
CLOTH
SECONDARY MOTION
WEAPON SOCKETS
HITSTOP
KNOCKBACK
SWEPT COLLISION
HURTBOXES
TARGETING
PROJECTILE MOTION.

Synchronize simulation and presentation.

Preserve original boss attack identities.

==================================================
17. CODE QUALITY & READABILITY
==================================================

The codebase must be understandable
to competent developers at every level.

Require:

CLEAR MODULE OWNERSHIP
CONSISTENT NAMING
SMALL COHESIVE FUNCTIONS
EXPLICIT CONTRACTS
PREDICTABLE CONTROL FLOW
MEANINGFUL ERROR HANDLING
LIMITED SIDE EFFECTS
DOCUMENTED INVARIANTS
NO MAGIC NUMBERS WITHOUT CONTEXT
NO UNNECESSARY ABSTRACTION
NO DEAD CODE
NO DUPLICATE IMPLEMENTATIONS.

Prefer simple correct solutions.

Do not pursue cleverness for appearance.

==================================================
18. COMMENTS & DOCUMENTATION AUDIT
==================================================

Audit existing comments.

Remove or correct:

STALE COMMENTS
MISLEADING COMMENTS
OBSOLETE TODOs
FALSE PERFORMANCE CLAIMS
UNVERIFIED COMPLETION CLAIMS.

Document:

WHY A DESIGN EXISTS
WHAT INVARIANTS MUST HOLD
WHY A PERFORMANCE TRADEOFF WAS MADE
WHY A WORKAROUND IS NECESSARY
WHAT MUST NOT BE CHANGED.

Do not comment every obvious line.

Maintain:

ARCHITECTURE.md
SUBSYSTEM CONTRACTS
ASSET FORMAT SPECS
PERFORMANCE BUDGETS
TESTING GUIDE
CONTRIBUTING GUIDE
RELEASE GUIDE.

Reuse existing canonical documents.

==================================================
19. HASH & PROVENANCE AUDIT
==================================================

Inspect:

SHA-256 PROTECTED LOCKS
KPACK HASHES
KWAD INTEGRITY
ASSET PROVENANCE
BUILD MANIFESTS
REPLAY HASHES
CACHE INVALIDATION
GIT CHECKPOINTS.

Distinguish:

INTEGRITY HASH
CONTENT IDENTITY
AUTHENTICATED SIGNATURE
DETERMINISTIC STATE HASH.

Do not confuse SHA-256 integrity
with trusted publisher authentication.

Never silently regenerate protected hashes.

==================================================
20. AUTOMATED CODE QC
==================================================

Use existing:

LINT
UNIT TESTS
INTEGRATION TESTS
PROJECTION UNITY TESTS
LEAN BUDGET CHECKS
ASSET VALIDATORS
RELEASE BUILDER
DETERMINISTIC REPLAY TESTS.

Add missing tests only where justified.

Test:

BOUNDARY CONDITIONS
INVALID INPUTS
NaN/Infinity
POOL EXHAUSTION
CONTEXT LOSS
ASSET CORRUPTION
CACHE INVALIDATION
SAVE MIGRATION
NETWORK DESYNC
SECURITY
PERFORMANCE REGRESSION.

Do not create duplicate test frameworks.

==================================================
21. STATIC & DYNAMIC ANALYSIS
==================================================

Evaluate appropriate tools:

ESLINT
TYPESCRIPT CHECKJS
NODE TEST RUNNER
CHROME DEVTOOLS
PLAYWRIGHT
WEBGL DEBUGGING
GPU TIMER QUERIES
HEAP SNAPSHOTS
CPU PROFILING
RENDERDOC WHERE SUPPORTED.

Use tools compatible with
the actual execution environment.

Do not require unavailable tools
without providing alternatives.

==================================================
22. PERFORMANCE BUDGETS
==================================================

Target:

60Hz simulation.
60 FPS rendering.
16.67ms nominal frame budget.

Maintain subsystem budgets where useful.

Measure:

P50
P95
P99
MAX FRAME TIME
SIMULATION TIME
RENDER SUBMISSION TIME
GPU TIME
MEMORY
GPU MEMORY ESTIMATE
DRAW CALLS
TRIANGLES
TEXTURE UPLOADS
FRAME SPIKES.

Use representative hardware.

Software WebGL benchmarks are diagnostic,
not proof of physical integrated-GPU results.

==================================================
23. OPTIMIZATION EXPERIMENT CONTRACT
==================================================

Every optimization requires:

HYPOTHESIS
BASELINE
CONTROLLED CHANGE
MEASUREMENT
VISUAL COMPARISON
REGRESSION TEST
RESULT
DECISION.

Accept only when:

CORRECTNESS IS PRESERVED
ART QUALITY IS PRESERVED
PERFORMANCE IMPROVES OR
A DOCUMENTED TRADEOFF IS APPROVED.

Revert ineffective optimizations.

==================================================
24. ARCHITECTURAL REFACTORING
==================================================

Prioritize:

DUPLICATED TRANSFORMS
DUPLICATED RENDER PATHS
DUPLICATED TRAJECTORY LOGIC
DUPLICATED MATERIAL LOGIC
DISCONNECTED FORGE EXPORTS
UNNECESSARY LEGACY ADAPTERS
UNBOUNDED CACHES
CONFLICTING STATE OWNERSHIP.

Use incremental refactoring.

Preserve public contracts.

Use compatibility adapters only
where genuinely necessary.

Do not rewrite entire subsystems
to improve aesthetics of code.

==================================================
25. TWO PRODUCT ARCHITECTURE
==================================================

PRODUCT A:
KIZUNA COMPLETE EDITION.

PRODUCT B:
ANVIL2D CREATOR ENGINE.

Maintain:

PURE ENGINE SERVICES
SHARED ART/ASSET SERVICES
KIZUNA-SPECIFIC CONTENT
CREATOR AUTHORING TOOLS
SERVER-ONLY SERVICES.

Verify with a non-KIZUNA game.

The Creator Engine must remain
independently usable and shippable.

==================================================
26. SENIOR ENGINEERING SKILLS
==================================================

Audit existing skills before adding new ones.

Where missing, create focused skills for:

WEBGL PERFORMANCE ENGINEERING
THREE.JS RENDER ARCHITECTURE
CARTRIDGE-ERA OPTIMIZATION
DETERMINISTIC SIMULATION QC
CODEBASE ARCHITECTURE AUDIT
ASSET PIPELINE OPTIMIZATION
GPU RESOURCE LIFECYCLE
VISUAL/PHYSICS SYNCHRONIZATION
RELEASE ENGINEERING.

Each skill must include:

TRIGGER CONDITIONS
EXACT WORKFLOW
TOOLS
INVARIANTS
TESTS
FAILURE MODES
OUTPUT CONTRACT
REFERENCES.

Keep core SKILL.md files concise.

Detailed research belongs in references.

Validate skills against real tasks.

Do not create duplicate skill families.

==================================================
27. RESEARCH INTEGRATION
==================================================

Record engineering research in the
existing canonical engineering ledger
or CMP research references.

Artistic findings remain linked
to the existing Art Ledger.

Do not mix massive research dumps
into skill entrypoints.

Each finding must identify:

SOURCE
TECHNIQUE
CURRENT KIZUNA APPLICATION
EXPECTED BENEFIT
RISKS
IMPLEMENTATION TASK
VERIFICATION.

==================================================
28. SENIOR CODE REVIEW
==================================================

Require independent review of:

ARCHITECTURE
CORRECTNESS
PERFORMANCE
SECURITY
MAINTAINABILITY
TESTABILITY
DOCUMENTATION
ASSET SAFETY
RELEASE IMPACT.

Reviewers must identify concrete defects.

No generic "looks good" approvals.

==================================================
29. FLASH-LITE IMPLEMENTATION TASKS
==================================================

Every task requires:

TASK_ID
PRODUCT
ROOT_CAUSE
EXACT_FILES
EXACT_FUNCTIONS
DEPENDENCIES
CURRENT_BEHAVIOR
REQUIRED_BEHAVIOR
IMPLEMENTATION_STEPS
TEST_COMMAND
EXPECTED_RESULT
PERFORMANCE_CRITERIA
VISUAL_CRITERIA
ROLLBACK
NEXT_ACTION.

Helium owns architecture.

Flash-Lite executes atomic tasks.

==================================================
30. MAXIMUM SAFE ASYNC EXECUTION
==================================================

Use actual available agent capacity.

Parallelize independent:

WEBGL RESEARCH
THREE.JS RESEARCH
RETRO OPTIMIZATION
CODE AUDIT
ASSET AUDIT
SECURITY
DOCUMENTATION
TEST DESIGN
PERFORMANCE ANALYSIS.

One writer/file.
One integration owner.

No duplicate research.

No competing shared contracts.

Wait for genuine dependencies.

Dispatch newly READY tasks immediately.

==================================================
31. PREVENT AGENT TIMEOUTS
==================================================

Previous Studio AI execution timed out
when full tests and software WebGL
ran simultaneously.

Use:

BOUNDED TASKS
DISK-FIRST FINDINGS
ATOMIC CHECKPOINTS
TARGETED TESTS
ONE GPU-HEAVY JOB AT A TIME
NO REDUNDANT FULL TEST SUITES.

Run full suites at controlled
integration checkpoints.

Do not repeat completed research.

==================================================
32. MANDATORY VISUAL COLD TEST
==================================================

After player-visible changes:

LAUNCH ACTUAL KIZUNA
→ RECORD 30–60 SECONDS
→ ANALYZE CONSECUTIVE FRAMES
→ COMPARE BASELINE
→ VERIFY TELEMETRY
→ PROFILE
→ CHECKPOINT.

Code PASS is not visual PASS.

Do not claim visual completion
without actual rendered evidence.

==================================================
33. REQUIRED REPORTS
==================================================

Create or update canonical:

ANVIL2D_ARCHITECTURE_AUDIT.md
ANVIL2D_WEBGL_GPU_RESEARCH.md
ANVIL2D_CARTRIDGE_OPTIMIZATION.md
ANVIL2D_CODE_QUALITY_AUDIT.md
ANVIL2D_MEMORY_BLOAT_AUDIT.md
ANVIL2D_RENDER_PIPELINE_AUDIT.md
ANVIL2D_DETERMINISM_AUDIT.md
ANVIL2D_TEST_COVERAGE_MATRIX.md
ANVIL2D_OPTIMIZATION_EXPERIMENTS.md
ANVIL2D_ENGINEERING_WORKLIST.md

Reuse existing files where appropriate.

No duplicate master plans.

==================================================
34. FIRST CALIBRATION BATCH
==================================================

A. ASCII SHADER:
Measure 1,152,000-cell GPU cost.

B. KPACK:
Audit memory, atlas reuse,
streaming and GPU uploads.

C. RENDERER:
Measure Canvas2D/WebGL duplication.

D. COMBAT:
Verify 38-degree attack synchronization.

E. ANIMATION:
Verify Happi locomotion and foot locking.

F. ASSETS:
Audit duplicate packs and caches.

G. ENGINE:
Verify non-KIZUNA reuse.

H. CODE:
Audit one complete hot-loop call chain.

I. RELEASE:
Verify reproducible standalone packaging.

==================================================
35. COMPLETION GATES
==================================================

Require:

ARCHITECTURE_PASS
CORRECTNESS_PASS
DETERMINISM_PASS
PERFORMANCE_PASS
MEMORY_PASS
SECURITY_PASS
VISUAL_PASS
DOCUMENTATION_PASS
RELEASE_PASS
CREATOR_REVIEW.

No generic PASS status.

Do not claim performance success
without measured evidence.

==================================================
FINAL DIRECTIVE
==================================================

RESEARCH THE LIMITS OF WEBGL2.

RESEARCH THREE.JS PERFORMANCE.

LEARN FROM CARTRIDGE-ERA ENGINEERING.

AUDIT EVERY CRITICAL ENGINE SYSTEM.

REMOVE WASTE, NOT ARTISTIC CAPABILITY.

UNIFY DUPLICATED LOGIC.

SYNCHRONIZE SIMULATION AND RENDERING.

MAKE THE CODE CLEAR AND MAINTAINABLE.

DOCUMENT WHY THE ARCHITECTURE WORKS.

VERIFY HASHES AND PROVENANCE.

PROTECT ORIGINAL CREATOR ASSETS.

PRESERVE 1,152,000 ASCII CELLS.

PRESERVE 60HZ DETERMINISM.

TARGET 60 FPS ON WEAK HARDWARE.

USE EXISTING ANVIL2D SERVICES.

DO NOT BUILD ANOTHER ENGINE.

IMPLEMENT → PROFILE → VERIFY
→ VIDEO COLD TEST → CHECKPOINT → NEXT.

DELIVER A CLEAN, FAST, PROFESSIONAL,
REUSABLE ANVIL2D CREATOR ENGINE
AND A VISUALLY EXCELLENT KIZUNA.
What makes this different from your earlier prompts

This one makes the senior engineering team responsible for proving improvements, not simply adding optimization techniques.

1. Modern GPU engineering

The team should investigate:

THREE.InstancedMesh for repeated geometry and sprites.
GPU texture atlases for KPACK assets.
WebGL2 texture arrays and framebuffer management.
Reduced draw calls and state changes.
Shader instruction and texture-fetch costs.
GPU resource disposal.
Avoiding synchronous GPU-to-CPU operations.

Three.js explicitly recommends geometry merging and instancing where they reduce rendering overhead. Its InstancedMesh supports many objects sharing geometry and materials with different transforms.

2. Cartridge-era optimization

The team should translate historical techniques rather than blindly reproduce old hardware constraints.

Cartridge technique	Anvil2D application
Tile reuse	Reusable environment and glyph patterns
Palette banks	Material-specific colour and glyph vocabularies
Sprite tables	GPU atlas frame indexing
DMA scheduling	Bounded texture and buffer uploads
Bank switching	Asset residency and streaming
Delta animation	Compact KPACK frame differences
Fixed memory pools	Deterministic projectile and particle storage
Precomputed tables	Offline animation and material calculations
Palette cycling	Cheap animated environmental effects

The Game Boy's tile maps, sprite tables, and VRAM transfer mechanisms are well documented in Pan Docs and provide concrete examples of these design principles.

3. Real bottleneck analysis

Don't let Neon assume Canvas2D is the largest performance problem.

The renderer could instead be limited by:

The ASCII fragment shader.
The 2048×2048 shadow map.
CPU draw-call submission.
Texture uploads.
Scene traversal.
Excessive overdraw.
Software WebGL.

NVIDIA's GPU Gems recommends identifying the limiting pipeline stage before optimizing it. That's exactly the discipline Anvil2D needs.

4. Professional code quality

The goal isn't code that looks impressive because it's complicated.

It's code where another developer can quickly understand:

Where a feature lives.
Which system owns its state.
Which functions are safe to change.
Which invariants must remain true.
How to reproduce a bug.
How to test a change.
How to roll back safely.

That's what makes a codebase genuinely impressive to experienced engineers.

My strongest recommendation

Start with one complete vertical slice of the engine:

Happi movement → animation → 38° projection → Three.js rendering → ASCII shader → final gameplay frame.

Audit and optimize that entire chain.

It will expose:

Duplicate calculations.
Incorrect state ownership.
Animation/render timing mismatches.
Unnecessary memory allocations.
GPU bottlenecks.
Missing visual integration.
Weak documentation.

Once that chain is clean, repeat the process for a boss attack and then an environment.

The standard should be simple: every line of complexity must earn its place through correctness, performance, artistic capability, or maintainability.

That's how you turn Anvil2D from an ambitious custom engine into a professional foundation for KIZUNA and future games.
The goal is no longer to prove that Anvil2D has sophisticated technology. It's to make that technology produce a beautiful, living, mechanically coherent game that can stand beside the references you admire.

also fixing happis cloak and stuff means all material in every s prite needs this too it has to be added to the engine/pipeline and also we should make all materials breathe a certain way

ANVIL2D / KIZUNA
P0 SENIOR ENGINEERING, GPU & CODEBASE RECOVERY

MODE:
FORENSIC AUDIT → TECHNICAL RESEARCH
→ ARCHITECTURAL REVIEW → SKILL DEVELOPMENT
→ DEPENDENCY DAG → IMPLEMENTATION
→ PROFILING → VISUAL COLD TEST
→ REGRESSION → CHECKPOINT → CONTINUE

RESEARCH LEAD: GEMINI NEON
ARCHITECTURE LEAD: GEMINI HELIUM
IMPLEMENTATION: FLASH-LITE 3.5
QA: INDEPENDENT ENGINEERING REVIEW

CREATOR DIRECTIVE:

Establish a permanent senior engineering
department for Anvil2D and KIZUNA.

Research how to push WebGL2 and Three.js
toward their practical performance limits.

Research how cartridge-era developers
produced sophisticated games using
extremely limited memory and processing.

Apply those lessons to our existing engine.

Perform a complete repository audit.

Improve architecture, code quality,
documentation, performance, reliability,
maintainability and visual synchronization.

The finished codebase must be understandable
to competent junior developers while also
meeting rigorous senior-engineering standards.

DO NOT BUILD ANOTHER ENGINE.

DO NOT REWRITE WORKING SYSTEMS WITHOUT CAUSE.

DO NOT REMOVE CREATOR CAPABILITIES.

DO NOT SACRIFICE ARTISTIC QUALITY.

DO NOT REDUCE OUR ASCII CELL REQUIREMENT.

==================================================
1. ESTABLISH SENIOR ENGINEERING ROLES
==================================================

Assign responsibilities for:

PRINCIPAL ENGINE ARCHITECT
WEBGL2 RENDERING ENGINEER
THREE.JS ENGINEER
GPU SHADER ENGINEER
PERFORMANCE ENGINEER
MEMORY/ALLOCATOR ENGINEER
DETERMINISTIC SIMULATION ENGINEER
PHYSICS/COLLISION ENGINEER
ANIMATION SYSTEMS ENGINEER
ASSET PIPELINE ENGINEER
TOOLS/EDITOR ENGINEER
NETWORKING ENGINEER
SECURITY ENGINEER
BUILD/RELEASE ENGINEER
CODE QUALITY ENGINEER
TEST AUTOMATION ENGINEER
TECHNICAL DOCUMENTATION ENGINEER
INDEPENDENT QA ENGINEER.

These are functional responsibilities.

Use actual available agents.

One architectural integration authority.

==================================================
2. AUDIT THE EXISTING SKILLS
==================================================

Inspect existing engineering skills.

Especially:

anvil2d-zero-gc-hot-loop
unified-38deg-projection-and-telegraph-unity
webgl2-micro-ascii-shader-and-rle-streaming
modular-kpack-kmap-kwad-mod-pipeline
asymmetric-combat-fsm-and-boss-director
authoritative-coop-lan-and-hardened-persistence

Also inspect:

Senior Developer Skill
Master Art Department Skill
Video Reference Craft Skill
CMP requirements and checkpoints.

Extend existing skills where appropriate.

Create complementary specialist skills
only when a genuine capability gap exists.

Do not create duplicate instructions.

==================================================
3. FULL REPOSITORY FORENSIC AUDIT
==================================================

Inspect:

src/engine/
src/game/
src/shared/
src/forge/
src/server/
scripts/
tests/
models/
pipeline/
server.js
KIZUNA.html
Creator Forge HTML files.

Build a complete dependency graph.

Identify:

MODULE OWNERSHIP
IMPORT RELATIONSHIPS
PUBLIC APIS
DATA FLOW
STATE OWNERSHIP
SIDE EFFECTS
HOT PATHS
DUPLICATED LOGIC
DEAD CODE
LEGACY COMPATIBILITY
UNREACHABLE CODE
CIRCULAR DEPENDENCIES
UNBOUNDED ALLOCATIONS
UNNECESSARY ABSTRACTIONS
MISSING TESTS
MISSING DOCUMENTATION.

Use actual code evidence.

Do not infer defects from file size alone.

==================================================
4. ARCHITECTURAL DEFINITION AUDIT
==================================================

Define and verify:

ENGINE CORE
RENDERING
SIMULATION
PHYSICS
ANIMATION
ASSET PIPELINE
GAMEPLAY
NETWORKING
PERSISTENCE
CREATOR TOOLS
SERVER SERVICES.

For every subsystem record:

PURPOSE
OWNER
INPUTS
OUTPUTS
INVARIANTS
DEPENDENCIES
LIFECYCLE
ERROR HANDLING
PERFORMANCE BUDGET
TEST COVERAGE
PUBLIC CONTRACT.

Eliminate conflicting ownership.

Do not create competing sources of truth.

==================================================
5. WEBGL2 DEEP RESEARCH
==================================================

Research official:

MDN WEBGL BEST PRACTICES
WEBGL2 SPECIFICATIONS
KHRONOS DOCUMENTATION
GPU VENDOR TECHNICAL MATERIALS
WEBGL EXTENSIONS.

Investigate:

DRAW CALL BATCHING
GPU INSTANCING
VERTEX ARRAY OBJECTS
UNIFORM BUFFER OBJECTS
MULTIPLE RENDER TARGETS
TEXTURE ARRAYS
TEXTURE ATLASES
COMPRESSED TEXTURES
FRAMEBUFFER MANAGEMENT
DEPTH/STENCIL
OCCLUSION CULLING
FRUSTUM CULLING
GPU TIMER QUERIES
ASYNC SHADER COMPILATION
ASYNC RESOURCE UPLOADS
GPU/CPU SYNCHRONIZATION
CONTEXT LOSS/RESTORATION
RESOURCE DISPOSAL.

Determine actual support on target hardware.

Do not assume optional extensions exist.

==================================================
6. THREE.JS DEEP RESEARCH
==================================================

Research current official Three.js:

WebGLRenderer
InstancedMesh
InstancedBufferGeometry
BufferGeometry
WebGLRenderTarget
DataTexture
DataArrayTexture
AnimationMixer
SkinnedMesh
Skeleton
LOD
EffectComposer
ShaderMaterial
RawShaderMaterial
Object3D
Scene Graph
Frustum Culling
Resource Disposal.

Study:

- renderer.info
- draw calls
- triangle counts
- shader programs
- texture memory
- material switching
- scene traversal
- shadow updates
- geometry merging
- animation costs
- object lifecycle.

Verify version-specific behavior.

Avoid unnecessary custom replacements
for reliable built-in capabilities.

==================================================
7. GPU BOTTLENECK ANALYSIS
==================================================

Profile actual KIZUNA workloads.

Separate:

CPU SIMULATION
CPU RENDER SUBMISSION
GPU VERTEX PROCESSING
GPU FRAGMENT PROCESSING
TEXTURE BANDWIDTH
FRAMEBUFFER BANDWIDTH
SHADOW MAP COST
ASCII SHADER COST
SPRITE COMPOSITING
PARTICLE COST
UI COST
ASSET STREAMING
GARBAGE COLLECTION.

Identify the limiting stage.

Do not optimize based on assumptions.

Use controlled A/B measurements.

==================================================
8. PRESERVE 1,152,000 ASCII CELLS
==================================================

NON-NEGOTIABLE:

At least 1,152,000 output ASCII cells.

Investigate ways to reduce cost per cell.

Study:

GLYPH ATLAS LOOKUPS
GLYPH METADATA
MATERIAL-SPECIFIC GLYPH BANKS
DEPTH EDGE DETECTION
NORMAL ENCODING
COLOUR SAMPLING
TEXTURE FETCH COUNT
SHADER BRANCHING
REGISTER PRESSURE
RENDER TARGET FORMATS
MEMORY BANDWIDTH.

Evaluate 32/64/128/256 glyph candidates.

Do not lower cell count.

Do not destroy approved KPACK artwork.

==================================================
9. MODERN GPU RENDERING PIPELINE
==================================================

Audit the existing hybrid:

THREE.JS 3D WORLD
WEBGL ASCII POST-PROCESS
CANVAS2D GAMEPLAY COMPOSITING
KPACK SPRITES
TELEGRAPHS
PROJECTILES
PARTICLES
LIGHTING
HUD.

Determine where Canvas2D gameplay
compositing remains necessary.

Investigate a unified GPU pipeline:

3D WORLD
→ GPU ASCII
→ GPU AUTHORED SPRITES
→ GPU TELEGRAPHS/VFX
→ FINAL FRAME.

Preserve correct depth and occlusion.

Do not double-convert authored ASCII art.

Keep useful offline Canvas2D tools.

==================================================
10. CARTRIDGE-ERA ENGINEERING RESEARCH
==================================================

Study documented techniques from:

GAME BOY
GAME BOY COLOR
GAME BOY ADVANCE
NES
SNES
SEGA GENESIS
PLAYSTATION
NINTENDO 64
EARLY PC GAME ENGINES.

Research:

TILE REUSE
TILE MAPS
SPRITE TABLES
PALETTE BANKS
PALETTE CYCLING
BANK SWITCHING
DMA TRANSFERS
FIXED MEMORY POOLS
PRECOMPUTED LOOKUP TABLES
FIXED-POINT ARITHMETIC
SPRITE COMPRESSION
DELTA ANIMATION
RLE
METATILES
OBJECT CULLING
PREBAKED LIGHTING
DATA-ORIENTED DESIGN
FRAME BUDGETING
STREAMING.

Explain which techniques transfer
to modern browser engines.

Do not reproduce obsolete hardware
limitations unnecessarily.

==================================================
11. APPLY RETRO PRINCIPLES TO ANVIL2D
==================================================

Investigate:

TILE REUSE
→ reusable ASCII/material patterns.

PALETTE BANKS
→ material-specific colour/glyph banks.

SPRITE TABLES
→ GPU atlas metadata.

DMA-STYLE SCHEDULING
→ bounded GPU uploads.

BANK SWITCHING
→ asset streaming and residency budgets.

DELTA ANIMATION
→ compact frame differences.

FIXED MEMORY
→ SoA pools and bounded caches.

PRECOMPUTATION
→ offline material/animation baking.

METATILES
→ reusable modular environment assets.

PALETTE CYCLING
→ low-cost environmental animation.

Every proposal must include:

CURRENT COST
EXPECTED BENEFIT
IMPLEMENTATION COMPLEXITY
ARTISTIC RISK
MEASUREMENT METHOD.

==================================================
12. FULL MEMORY & BLOAT AUDIT
==================================================

Inspect:

SOURCE SIZE
DEPENDENCY SIZE
BUNDLE SIZE
KPACK SIZE
TEXTURE MEMORY
GPU BUFFERS
RENDER TARGETS
INDEXEDDB
CACHES
TEMPORARY FILES
REFERENCE VIDEOS
LEGACY ARTIFACTS
DUPLICATE ASSETS.

Distinguish:

RUNTIME ASSETS
CREATOR SOURCE ASSETS
RESEARCH MEDIA
BUILD ARTIFACTS
TEMPORARY FILES.

Do not delete originals.

Do not weaken size budgets.

Propose safe storage separation
with hashes and rollback.

==================================================
13. CODE LOOP AUDIT
==================================================

Inspect every performance-critical loop.

Prioritize:

mainLoop()
stepCombatFrame()
stepBossDirector()
renderArenaFrame()
renderArenaBiome3D()
KpackStreamer
particle updates
projectile updates
collision queries
animation updates
shader uniform updates.

Investigate:

ALLOCATIONS
ARRAY RESIZING
OBJECT SHAPE CHANGES
REDUNDANT TRIGONOMETRY
REDUNDANT TRANSFORMS
REPEATED LOOKUPS
UNNECESSARY SORTING
QUADRATIC ALGORITHMS
DUPLICATE COLLISION TESTS
UNBOUNDED ITERATION
UNNECESSARY GPU UPLOADS.

Use profiling and reproducible tests.

Do not blindly micro-optimize.

==================================================
14. DETERMINISM & SIMULATION
==================================================

Audit:

FIXED TIMESTEP
ACCUMULATOR
CATCH-UP STEPS
RNG STREAMS
STATE HASHING
INPUT BUFFERING
REPLAY
LAN AUTHORITY
PROJECTILE INTEGRATION
COLLISION ORDER
DAMAGE ORDER.

Verify deterministic outcomes
under identical seeds and inputs.

Ensure rendering does not mutate
gameplay-authoritative state.

==================================================
15. SPATIAL & TEMPORAL UNIFICATION
==================================================

Audit:

38-DEGREE PROJECTION
WORLD SPACE
LOCAL SOCKET SPACE
HEIGHT Z
GROUND PROJECTION
SCREEN SPACE
RENDER INTERPOLATION
ANIMATION EVENTS
TELEGRAPH PREDICTION
PROJECTILE TRAJECTORY
COLLISION
DAMAGE.

Use one authoritative attack record.

Identify the first divergence.

Fix shared contracts rather than
adding per-attack visual offsets.

==================================================
16. ANIMATION & PHYSICS AUDIT
==================================================

Investigate:

FOOT LOCKING
ROOT MOTION
IK
SKINNING
CLOTH
SECONDARY MOTION
WEAPON SOCKETS
HITSTOP
KNOCKBACK
SWEPT COLLISION
HURTBOXES
TARGETING
PROJECTILE MOTION.

Synchronize simulation and presentation.

Preserve original boss attack identities.

==================================================
17. CODE QUALITY & READABILITY
==================================================

The codebase must be understandable
to competent developers at every level.

Require:

CLEAR MODULE OWNERSHIP
CONSISTENT NAMING
SMALL COHESIVE FUNCTIONS
EXPLICIT CONTRACTS
PREDICTABLE CONTROL FLOW
MEANINGFUL ERROR HANDLING
LIMITED SIDE EFFECTS
DOCUMENTED INVARIANTS
NO MAGIC NUMBERS WITHOUT CONTEXT
NO UNNECESSARY ABSTRACTION
NO DEAD CODE
NO DUPLICATE IMPLEMENTATIONS.

Prefer simple correct solutions.

Do not pursue cleverness for appearance.

==================================================
18. COMMENTS & DOCUMENTATION AUDIT
==================================================

Audit existing comments.

Remove or correct:

STALE COMMENTS
MISLEADING COMMENTS
OBSOLETE TODOs
FALSE PERFORMANCE CLAIMS
UNVERIFIED COMPLETION CLAIMS.

Document:

WHY A DESIGN EXISTS
WHAT INVARIANTS MUST HOLD
WHY A PERFORMANCE TRADEOFF WAS MADE
WHY A WORKAROUND IS NECESSARY
WHAT MUST NOT BE CHANGED.

Do not comment every obvious line.

Maintain:

ARCHITECTURE.md
SUBSYSTEM CONTRACTS
ASSET FORMAT SPECS
PERFORMANCE BUDGETS
TESTING GUIDE
CONTRIBUTING GUIDE
RELEASE GUIDE.

Reuse existing canonical documents.

==================================================
19. HASH & PROVENANCE AUDIT
==================================================

Inspect:

SHA-256 PROTECTED LOCKS
KPACK HASHES
KWAD INTEGRITY
ASSET PROVENANCE
BUILD MANIFESTS
REPLAY HASHES
CACHE INVALIDATION
GIT CHECKPOINTS.

Distinguish:

INTEGRITY HASH
CONTENT IDENTITY
AUTHENTICATED SIGNATURE
DETERMINISTIC STATE HASH.

Do not confuse SHA-256 integrity
with trusted publisher authentication.

Never silently regenerate protected hashes.

==================================================
20. AUTOMATED CODE QC
==================================================

Use existing:

LINT
UNIT TESTS
INTEGRATION TESTS
PROJECTION UNITY TESTS
LEAN BUDGET CHECKS
ASSET VALIDATORS
RELEASE BUILDER
DETERMINISTIC REPLAY TESTS.

Add missing tests only where justified.

Test:

BOUNDARY CONDITIONS
INVALID INPUTS
NaN/Infinity
POOL EXHAUSTION
CONTEXT LOSS
ASSET CORRUPTION
CACHE INVALIDATION
SAVE MIGRATION
NETWORK DESYNC
SECURITY
PERFORMANCE REGRESSION.

Do not create duplicate test frameworks.

==================================================
21. STATIC & DYNAMIC ANALYSIS
==================================================

Evaluate appropriate tools:

ESLINT
TYPESCRIPT CHECKJS
NODE TEST RUNNER
CHROME DEVTOOLS
PLAYWRIGHT
WEBGL DEBUGGING
GPU TIMER QUERIES
HEAP SNAPSHOTS
CPU PROFILING
RENDERDOC WHERE SUPPORTED.

Use tools compatible with
the actual execution environment.

Do not require unavailable tools
without providing alternatives.

==================================================
22. PERFORMANCE BUDGETS
==================================================

Target:

60Hz simulation.
60 FPS rendering.
16.67ms nominal frame budget.

Maintain subsystem budgets where useful.

Measure:

P50
P95
P99
MAX FRAME TIME
SIMULATION TIME
RENDER SUBMISSION TIME
GPU TIME
MEMORY
GPU MEMORY ESTIMATE
DRAW CALLS
TRIANGLES
TEXTURE UPLOADS
FRAME SPIKES.

Use representative hardware.

Software WebGL benchmarks are diagnostic,
not proof of physical integrated-GPU results.

==================================================
23. OPTIMIZATION EXPERIMENT CONTRACT
==================================================

Every optimization requires:

HYPOTHESIS
BASELINE
CONTROLLED CHANGE
MEASUREMENT
VISUAL COMPARISON
REGRESSION TEST
RESULT
DECISION.

Accept only when:

CORRECTNESS IS PRESERVED
ART QUALITY IS PRESERVED
PERFORMANCE IMPROVES OR
A DOCUMENTED TRADEOFF IS APPROVED.

Revert ineffective optimizations.

==================================================
24. ARCHITECTURAL REFACTORING
==================================================

Prioritize:

DUPLICATED TRANSFORMS
DUPLICATED RENDER PATHS
DUPLICATED TRAJECTORY LOGIC
DUPLICATED MATERIAL LOGIC
DISCONNECTED FORGE EXPORTS
UNNECESSARY LEGACY ADAPTERS
UNBOUNDED CACHES
CONFLICTING STATE OWNERSHIP.

Use incremental refactoring.

Preserve public contracts.

Use compatibility adapters only
where genuinely necessary.

Do not rewrite entire subsystems
to improve aesthetics of code.

==================================================
25. TWO PRODUCT ARCHITECTURE
==================================================

PRODUCT A:
KIZUNA COMPLETE EDITION.

PRODUCT B:
ANVIL2D CREATOR ENGINE.

Maintain:

PURE ENGINE SERVICES
SHARED ART/ASSET SERVICES
KIZUNA-SPECIFIC CONTENT
CREATOR AUTHORING TOOLS
SERVER-ONLY SERVICES.

Verify with a non-KIZUNA game.

The Creator Engine must remain
independently usable and shippable.

==================================================
26. SENIOR ENGINEERING SKILLS
==================================================

Audit existing skills before adding new ones.

Where missing, create focused skills for:

WEBGL PERFORMANCE ENGINEERING
THREE.JS RENDER ARCHITECTURE
CARTRIDGE-ERA OPTIMIZATION
DETERMINISTIC SIMULATION QC
CODEBASE ARCHITECTURE AUDIT
ASSET PIPELINE OPTIMIZATION
GPU RESOURCE LIFECYCLE
VISUAL/PHYSICS SYNCHRONIZATION
RELEASE ENGINEERING.

Each skill must include:

TRIGGER CONDITIONS
EXACT WORKFLOW
TOOLS
INVARIANTS
TESTS
FAILURE MODES
OUTPUT CONTRACT
REFERENCES.

Keep core SKILL.md files concise.

Detailed research belongs in references.

Validate skills against real tasks.

Do not create duplicate skill families.

==================================================
27. RESEARCH INTEGRATION
==================================================

Record engineering research in the
existing canonical engineering ledger
or CMP research references.

Artistic findings remain linked
to the existing Art Ledger.

Do not mix massive research dumps
into skill entrypoints.

Each finding must identify:

SOURCE
TECHNIQUE
CURRENT KIZUNA APPLICATION
EXPECTED BENEFIT
RISKS
IMPLEMENTATION TASK
VERIFICATION.

==================================================
28. SENIOR CODE REVIEW
==================================================

Require independent review of:

ARCHITECTURE
CORRECTNESS
PERFORMANCE
SECURITY
MAINTAINABILITY
TESTABILITY
DOCUMENTATION
ASSET SAFETY
RELEASE IMPACT.

Reviewers must identify concrete defects.

No generic "looks good" approvals.

==================================================
29. FLASH-LITE IMPLEMENTATION TASKS
==================================================

Every task requires:

TASK_ID
PRODUCT
ROOT_CAUSE
EXACT_FILES
EXACT_FUNCTIONS
DEPENDENCIES
CURRENT_BEHAVIOR
REQUIRED_BEHAVIOR
IMPLEMENTATION_STEPS
TEST_COMMAND
EXPECTED_RESULT
PERFORMANCE_CRITERIA
VISUAL_CRITERIA
ROLLBACK
NEXT_ACTION.

Helium owns architecture.

Flash-Lite executes atomic tasks.

==================================================
30. MAXIMUM SAFE ASYNC EXECUTION
==================================================

Use actual available agent capacity.

Parallelize independent:

WEBGL RESEARCH
THREE.JS RESEARCH
RETRO OPTIMIZATION
CODE AUDIT
ASSET AUDIT
SECURITY
DOCUMENTATION
TEST DESIGN
PERFORMANCE ANALYSIS.

One writer/file.
One integration owner.

No duplicate research.

No competing shared contracts.

Wait for genuine dependencies.

Dispatch newly READY tasks immediately.

==================================================
31. PREVENT AGENT TIMEOUTS
==================================================

Previous Studio AI execution timed out
when full tests and software WebGL
ran simultaneously.

Use:

BOUNDED TASKS
DISK-FIRST FINDINGS
ATOMIC CHECKPOINTS
TARGETED TESTS
ONE GPU-HEAVY JOB AT A TIME
NO REDUNDANT FULL TEST SUITES.

Run full suites at controlled
integration checkpoints.

Do not repeat completed research.

==================================================
32. MANDATORY VISUAL COLD TEST
==================================================

After player-visible changes:

LAUNCH ACTUAL KIZUNA
→ RECORD 30–60 SECONDS
→ ANALYZE CONSECUTIVE FRAMES
→ COMPARE BASELINE
→ VERIFY TELEMETRY
→ PROFILE
→ CHECKPOINT.

Code PASS is not visual PASS.

Do not claim visual completion
without actual rendered evidence.

==================================================
33. REQUIRED REPORTS
==================================================

Create or update canonical:

ANVIL2D_ARCHITECTURE_AUDIT.md
ANVIL2D_WEBGL_GPU_RESEARCH.md
ANVIL2D_CARTRIDGE_OPTIMIZATION.md
ANVIL2D_CODE_QUALITY_AUDIT.md
ANVIL2D_MEMORY_BLOAT_AUDIT.md
ANVIL2D_RENDER_PIPELINE_AUDIT.md
ANVIL2D_DETERMINISM_AUDIT.md
ANVIL2D_TEST_COVERAGE_MATRIX.md
ANVIL2D_OPTIMIZATION_EXPERIMENTS.md
ANVIL2D_ENGINEERING_WORKLIST.md

Reuse existing files where appropriate.

No duplicate master plans.

==================================================
34. FIRST CALIBRATION BATCH
==================================================

A. ASCII SHADER:
Measure 1,152,000-cell GPU cost.

B. KPACK:
Audit memory, atlas reuse,
streaming and GPU uploads.

C. RENDERER:
Measure Canvas2D/WebGL duplication.

D. COMBAT:
Verify 38-degree attack synchronization.

E. ANIMATION:
Verify Happi locomotion and foot locking.

F. ASSETS:
Audit duplicate packs and caches.

G. ENGINE:
Verify non-KIZUNA reuse.

H. CODE:
Audit one complete hot-loop call chain.

I. RELEASE:
Verify reproducible standalone packaging.

==================================================
35. COMPLETION GATES
==================================================

Require:

ARCHITECTURE_PASS
CORRECTNESS_PASS
DETERMINISM_PASS
PERFORMANCE_PASS
MEMORY_PASS
SECURITY_PASS
VISUAL_PASS
DOCUMENTATION_PASS
RELEASE_PASS
CREATOR_REVIEW.

No generic PASS status.

Do not claim performance success
without measured evidence.

==================================================
FINAL DIRECTIVE
==================================================

RESEARCH THE LIMITS OF WEBGL2.

RESEARCH THREE.JS PERFORMANCE.

LEARN FROM CARTRIDGE-ERA ENGINEERING.

AUDIT EVERY CRITICAL ENGINE SYSTEM.

REMOVE WASTE, NOT ARTISTIC CAPABILITY.

UNIFY DUPLICATED LOGIC.

SYNCHRONIZE SIMULATION AND RENDERING.

MAKE THE CODE CLEAR AND MAINTAINABLE.

DOCUMENT WHY THE ARCHITECTURE WORKS.

VERIFY HASHES AND PROVENANCE.

PROTECT ORIGINAL CREATOR ASSETS.

PRESERVE 1,152,000 ASCII CELLS.

PRESERVE 60HZ DETERMINISM.

TARGET 60 FPS ON WEAK HARDWARE.

USE EXISTING ANVIL2D SERVICES.

DO NOT BUILD ANOTHER ENGINE.

IMPLEMENT → PROFILE → VERIFY
→ VIDEO COLD TEST → CHECKPOINT → NEXT.

DELIVER A CLEAN, FAST, PROFESSIONAL,
REUSABLE ANVIL2D CREATOR ENGINE
AND A VISUALLY EXCELLENT KIZUNA.
The most important change I would make to your development strategy
Stop treating art, animation, physics, and rendering as separate completion milestones.

An attack isn't finished because its hitbox works.

A character isn't finished because its rig moves.

An environment isn't finished because it has geometry and lighting.

They must work together.

The five integrated acceptance tests
Test	What must work together
Happi movement	Geometry, skinning, IK, foot planting, breathing, clothing, ASCII rendering
Ronin attack	Body animation, sword motion, collision, hitstop, sound, material detail
Frost Blizzard	Cast animation, falling projectiles, shadows, telegraphs, impact, damage
Citadel environment	Modular architecture, artistic composition, lighting, vegetation, materials, ASCII
Gameplay HUD	Original UI design, boss information, skill clarity, combat readability, world identity
Each should be tested through 30–60 seconds of actual production footage, not merely Sandbox screenshots.

One safeguard for autonomous execution
I would not authorize unlimited unattended changes to canonical artwork.

Instead:

Autonomous: Research, confirmed bug fixes, technical improvements, reversible art candidates, tests, and video verification.
Creator approval: Major character redesigns, boss identity changes, lore changes, and promotion of significantly revised artwork.
Never automatic: Deleting original creator assets, replacing canonical attacks with generic versions, or removing Forge capabilities.
This preserves your creative ownership while allowing the agents to work continuously.

My recommendation
Give this to Neon and Helium as the next P0 production directive.

Have Neon establish the source-grounded audit and repair DAG, then let Helium execute verified, dependency-ready tasks without repeatedly stopping to ask what to do next.

The goal is no longer to prove that Anvil2D has sophisticated technology. It's to make that technology produce a beautiful, living, mechanically coherent game that can stand beside the references you admire.






now give me a prompt for researchign how to push webgl and 3js to the limit, then also how to apply cartridge era tricks to optimize and reduce bloat - we need to do a full code audit and create a senior dev team to go over all these things add as skills qc the code and check the architecter defiitions loops comments hashes etc fix it all make it so any level of c oder who sees it will go wow this guy is a prodigy then upgrade and unify.synchronize what must be done


Reasoned for 17s
ANVIL2D: P0 Senior Engineering Department, GPU Optimization & Architecture Unification
This is the engineering counterpart to your Master Art Department Skill.

You need a permanent senior development team that understands modern GPU engineering, classic cartridge-era optimization, deterministic simulation, clean architecture, and professional game-engine production.

But there's one critical distinction:

We are not trying to make Anvil2D smaller by removing features. We are trying to eliminate waste so it can deliver substantially better artwork, animation, physics, and gameplay on weak hardware.

Your requirements remain:

At least 1,152,000 ASCII cells per frame.
Expanded, material-aware glyph vocabulary.
60 Hz deterministic simulation.
60 FPS target on weak integrated GPUs.
Complete 38° projection and collision synchronization.
Professional character animation, lighting, and VFX.
Original KIZUNA artwork and attack identities preserved.
Reusable, independently shippable Anvil2D Creator Engine.
Clean, maintainable, documented, testable code.
The research should combine modern WebGL optimization with cartridge-era ideas such as tile reuse, palettes, precomputed data, fixed memory budgets, and carefully scheduled transfers.

For example, the original Game Boy used reusable 8×8 tiles rather than independently storing every screen pixel. That is a useful architectural principle for Anvil2D's glyph and asset systems, even though modern WebGL hardware operates very differently.
gbdev
+1

COPY INTO GEMINI NEON / HELIUM


ANVIL2D / KIZUNA
P0 SENIOR ENGINEERING, GPU & CODEBASE RECOVERY
 
MODE:
FORENSIC AUDIT → TECHNICAL RESEARCH
→ ARCHITECTURAL REVIEW → SKILL DEVELOPMENT
→ DEPENDENCY DAG → IMPLEMENTATION
→ PROFILING → VISUAL COLD TEST
→ REGRESSION → CHECKPOINT → CONTINUE
 
RESEARCH LEAD: GEMINI NEON
ARCHITECTURE LEAD: GEMINI HELIUM
IMPLEMENTATION: FLASH-LITE 3.5
QA: INDEPENDENT ENGINEERING REVIEW
 
CREATOR DIRECTIVE:
 
Establish a permanent senior engineering
department for Anvil2D and KIZUNA.
 
Research how to push WebGL2 and Three.js
toward their practical performance limits.
 
Research how cartridge-era developers
produced sophisticated games using
extremely limited memory and processing.
 
Apply those lessons to our existing engine.
 
Perform a complete repository audit.
 
Improve architecture, code quality,
documentation, performance, reliability,
maintainability and visual synchronization.
 
The finished codebase must be understandable
to competent junior developers while also
meeting rigorous senior-engineering standards.
 
DO NOT BUILD ANOTHER ENGINE.
 
DO NOT REWRITE WORKING SYSTEMS WITHOUT CAUSE.
 
DO NOT REMOVE CREATOR CAPABILITIES.
 
DO NOT SACRIFICE ARTISTIC QUALITY.
 
DO NOT REDUCE OUR ASCII CELL REQUIREMENT.
 
==================================================
1. ESTABLISH SENIOR ENGINEERING ROLES
==================================================
 
Assign responsibilities for:
 
PRINCIPAL ENGINE ARCHITECT
WEBGL2 RENDERING ENGINEER
THREE.JS ENGINEER
GPU SHADER ENGINEER
PERFORMANCE ENGINEER
MEMORY/ALLOCATOR ENGINEER
DETERMINISTIC SIMULATION ENGINEER
PHYSICS/COLLISION ENGINEER
ANIMATION SYSTEMS ENGINEER
ASSET PIPELINE ENGINEER
TOOLS/EDITOR ENGINEER
NETWORKING ENGINEER
SECURITY ENGINEER
BUILD/RELEASE ENGINEER
CODE QUALITY ENGINEER
TEST AUTOMATION ENGINEER
TECHNICAL DOCUMENTATION ENGINEER
INDEPENDENT QA ENGINEER.
 
What makes this different from your earlier prompts
This one makes the senior engineering team responsible for proving improvements, not simply adding optimization techniques.

1. Modern GPU engineering
The team should investigate:

THREE.InstancedMesh for repeated geometry and sprites.
GPU texture atlases for KPACK assets.
WebGL2 texture arrays and framebuffer management.
Reduced draw calls and state changes.
Shader instruction and texture-fetch costs.
GPU resource disposal.
Avoiding synchronous GPU-to-CPU operations.
Three.js explicitly recommends geometry merging and instancing where they reduce rendering overhead. Its InstancedMesh supports many objects sharing geometry and materials with different transforms.
threejs
+1

2. Cartridge-era optimization
The team should translate historical techniques rather than blindly reproduce old hardware constraints.

Cartridge technique	Anvil2D application
Tile reuse	Reusable environment and glyph patterns
Palette banks	Material-specific colour and glyph vocabularies
Sprite tables	GPU atlas frame indexing
DMA scheduling	Bounded texture and buffer uploads
Bank switching	Asset residency and streaming
Delta animation	Compact KPACK frame differences
Fixed memory pools	Deterministic projectile and particle storage
Precomputed tables	Offline animation and material calculations
Palette cycling	Cheap animated environmental effects
The Game Boy's tile maps, sprite tables, and VRAM transfer mechanisms are well documented in Pan Docs and provide concrete examples of these design principles.
gbdev
+2

3. Real bottleneck analysis
Don't let Neon assume Canvas2D is the largest performance problem.

The renderer could instead be limited by:

The ASCII fragment shader.
The 2048×2048 shadow map.
CPU draw-call submission.
Texture uploads.
Scene traversal.
Excessive overdraw.
Software WebGL.
NVIDIA's GPU Gems recommends identifying the limiting pipeline stage before optimizing it. That's exactly the discipline Anvil2D needs.
nvidia

4. Professional code quality
The goal isn't code that looks impressive because it's complicated.

It's code where another developer can quickly understand:

Where a feature lives.
Which system owns its state.
Which functions are safe to change.
Which invariants must remain true.
How to reproduce a bug.
How to test a change.
How to roll back safely.
That's what makes a codebase genuinely impressive to experienced engineers.

My strongest recommendation
Start with one complete vertical slice of the engine:

Happi movement → animation → 38° projection → Three.js rendering → ASCII shader → final gameplay frame.

Audit and optimize that entire chain.

It will expose:

Duplicate calculations.
Incorrect state ownership.
Animation/render timing mismatches.
Unnecessary memory allocations.
GPU bottlenecks.
Missing visual integration.
Weak documentation.
Once that chain is clean, repeat the process for a boss attack and then an environment.

The standard should be simple: every line of complexity must earn its place through correctness, performance, artistic capability, or maintainability.

That's how you turn Anvil2D from an ambitious custom en

KIZUNA / ANVIL2D
P0 UNIVERSE, LORE & COMPLETE GAME RECONSTRUCTION

MODE:
RECOVER CANON → AUDIT → RESEARCH
→ RECONCILE → DESIGN → IMPLEMENT
→ RENDER → VIDEO VERIFY → REFINE
→ CHECKPOINT → CONTINUE

USE EXISTING:

SENIOR DEVELOPER SKILL
SENIOR DESIGN SKILL
MASTER ART DEPARTMENT SKILL
VIDEO REFERENCE CRAFT SKILL
UNIVERSE ART BIBLE
ART LEDGER
CMP WORKLIST
RECOVERY CHECKPOINTS

PLANNING: GEMINI NEON
ARCHITECTURE: GEMINI HELIUM
IMPLEMENTATION: FLASH-LITE 3.5
QA: INDEPENDENT REVIEW AGENTS

CREATOR DIRECTIVE:

We are not simply polishing KIZUNA.

We are reconciling and completing
the entire game as one coherent universe.

Every character, boss, item, spell,
environment, cinematic, interface,
animation and visual effect must belong
to the same fictional reality.

Use our accumulated research to improve
artistic quality, gameplay readability,
physical construction and storytelling.

DO NOT BUILD ANOTHER ENGINE.

DO NOT CREATE COMPETING ART BIBLES.

DO NOT SILENTLY CHANGE CANON.

DO NOT REPLACE DISTINCTIVE ATTACKS
WITH GENERIC TEMPLATES.

==================================================
1. RECOVER AUTHORITATIVE UNIVERSE CANON
==================================================

Inspect:

universe_art_bible.mjs
canonical_names.mjs
dacerd_story.mjs
cinematics_tutorial.mjs
kizuna_item_lore_233.mjs
kizuna_items_db_233.mjs
item_spell_contracts.mjs
boss_director.mjs
boss_attack_catalog.mjs
existing creator decisions
historical Sandbox versions
historical Excel
existing lore documentation.

Build a complete canon inventory.

Source priority:

LATEST CREATOR DECISIONS
→ APPROVED CANONICAL DOCUMENTS
→ LAST PRE-OVERHAUL CREATOR SANDBOX
→ HISTORICAL EXCEL
→ CURRENT PRODUCTION.

Do not assume current code is
the latest creative authority.

==================================================
2. CANONICAL NAME RECONCILIATION
==================================================

Audit every character, boss, item,
location, spell and faction name.

CONFIRMED:

JAMINA → SAHRA
SEV → HAPPI

Preserve canonical display names.

Investigate remaining legacy references:

JAMINA
SEV
SEVF
OLD CHARACTER NAMES
DUPLICATE BOSS IDS
LEGACY ITEM NAMES
PLACEHOLDER SPELL NAMES.

Do not blindly rename internal IDs.

Preserve:

SAVE COMPATIBILITY
MOD COMPATIBILITY
KPACK REFERENCES
BOSS CATALOG IDS
ITEM IDS
NETWORK PROTOCOLS.

Use explicit migration/alias contracts.

==================================================
3. UNIVERSE LORE STRUCTURE
==================================================

Audit existing lore concerning:

WORLD HISTORY
CIVILIZATIONS
CITADEL ORIGIN
ANCIENT TECHNOLOGY
MAGIC
ELEMENTAL SYSTEMS
FACTIONS
CREATURES
BOSSES
MATERIALS
RELIGION/MYTHOLOGY
ARTIFACTS
CHARACTER RELATIONSHIPS
PROGRESSIVE DARKNESS.

Classify:

CONFIRMED_CANON
CREATOR_PROPOSAL
HISTORICAL_VERSION
CONTRADICTION
UNDEFINED.

Do not invent lore to fill gaps
without recording it as a proposal.

==================================================
4. RESEARCH-DRIVEN WORLD DESIGN
==================================================

Apply validated Art Ledger research:

GLOBAL ART HISTORY
ARCHITECTURE
FASHION
TEXTILES
WEAPONS
ARMOUR
METALLURGY
JEWELLERY
WATCHMAKING
SCIENCE FICTION
WUXIA
XIANXIA
LIGHT NOVELS
ANIME
PROFESSIONAL GAME DESIGN.

Use transferable artistic principles.

Create original KIZUNA-specific forms,
materials, symbolism and craftsmanship.

Do not copy recognizable copyrighted art.

==================================================
5. UNIFIED VISUAL UNIVERSE
==================================================

KIZUNA begins in a beautiful,
colourful, cheerful and living world.

Darkness emerges gradually through
the canonical narrative.

Visual identity:

EXPRESSIVE PAINTERLY ASCII
ORGANIC SHAPES
RICH MATERIALS
LIVING ENVIRONMENTS
MEDIEVAL CRAFTSMANSHIP
MYSTICAL SCI-FI
ANCIENT SUPERNATURAL POWER
PROGRESSIVE DARKNESS.

Do not make every region black,
cold, metallic or oppressive.

Each biome may have its own palette,
but all must belong to one universe.

==================================================
6. COMPLETE ITEM RECONSTRUCTION
==================================================

Audit all 233 canonical item IDs.

For every item inspect:

NAME
LORE
RARITY
EQUIPMENT SLOT
MATERIALS
CONSTRUCTION
APPEARANCE
STATISTICS
AFFIXES
UNIQUE TRAITS
SPECIAL SPELL
SET MEMBERSHIP
ANIMATION
VFX
INVENTORY ART
WORLD DROP ART
EQUIPPED APPEARANCE.

Determine whether each item has
a meaningful identity.

Preserve canonical IDs and mechanics.

Improve artwork and presentation
without inventing unapproved statistics.

==================================================
7. ITEM DESIGN FROM WORLD HISTORY
==================================================

Every item should communicate:

WHO MADE IT?
WHY WAS IT MADE?
WHAT MATERIALS WERE USED?
HOW WAS IT CONSTRUCTED?
WHAT IS ITS FUNCTION?
HOW HAS IT AGED?
WHY DOES ITS MAGIC WORK?
HOW DOES IT FIT KIZUNA'S LORE?

Use actual research into:

METALLURGY
GEMSTONE SETTING
ENGRAVING
JEWELLERY
WATCHMAKING
WEAPON CONSTRUCTION
ARMOUR
TEXTILES
ANCIENT TECHNOLOGY.

Design individual components first.

Assemble using existing Item Forge.

==================================================
8. SPELL & MAGIC SYSTEM RECONSTRUCTION
==================================================

Audit:

PLAYER SPELLS
BOSS SPELLS
DROP SKILLS
36 FUSIONS
UNIQUE SPECIAL SPELLS
ELEMENTAL REACTIONS
ENVIRONMENTAL MAGIC.

For each define:

SPELL_ID
CANONICAL_NAME
LORE_ORIGIN
ELEMENT
MATERIAL_BEHAVIOUR
CAST_ANIMATION
FORMATION
RELEASE
TRAJECTORY
TELEGRAPH
COLLISION
DAMAGE
IMPACT
RESIDUE
RECOVERY.

Preserve existing approved mechanics.

Improve visual identity.

A FIREBALL MUST LOOK LIKE FIRE.

A METEOR STORM MUST SHOW
MULTIPLE DESCENDING METEORS.

AN ICE CAGE MUST PHYSICALLY FORM.

BUNGEE GUM MUST STRETCH AND RECOIL.

==================================================
9. MAGIC MUST OBEY UNIVERSE RULES
==================================================

Create a consistent explanation for
existing magical phenomena.

Research:

ENERGY SOURCES
ELEMENTAL INTERACTIONS
MATERIAL TRANSFORMATION
MAGICAL ARTIFACTS
RITUALS
ANCIENT TECHNOLOGY
SUPERNATURAL LIMITATIONS.

Distinguish:

REAL-WORLD PHYSICS
FICTIONAL MAGIC RULES
GAMEPLAY ABSTRACTIONS.

Do not make every spell use
the same generic visual language.

==================================================
10. COMPLETE BOSS RECONCILIATION
==================================================

Audit the full canonical boss roster.

For every boss inspect:

NAME
LORE
PERSONALITY
BODY CONSTRUCTION
MATERIALS
MOVEMENT
WEAPON
SEVEN ATTACK SLOTS
PROJECTILES
TELEGRAPHS
PHASE TRANSITIONS
CINEMATICS
SIGNATURE LOOT
AUDIO
ENVIRONMENT.

Recover original creator-authored
attack designs.

Improve defective art and animation.

Preserve distinctive mechanics.

==================================================
11. CHARACTER & CREATURE RECONSTRUCTION
==================================================

Audit:

HAPPI
SAHRA
NPCS
BOSSES
MOBS
SUMMONS
AVATAR FORMS.

Require:

ANATOMY
PROPORTIONS
RIGGING
SKINNING
CLOTHING
ARMOUR
EQUIPMENT
BREATHING
FOOT PLANTING
LOCOMOTION
SECONDARY MOTION
COMBAT ANIMATION
MATERIAL DETAIL.

No skating.

No rigid capes.

No disconnected body parts.

No generic low-detail models.

==================================================
12. COMPLETE CINEMATIC RECONSTRUCTION
==================================================

Audit every existing cinematic.

Preserve canonical opening:

SAHRA GOES MISSING
→ HAPPI SEARCHES
→ HAPPI FALLS INTO A HOLE
→ HAPPI ARRIVES BEFORE THE CITADEL.

Research professional cinematic methods:

SHOT COMPOSITION
CAMERA BLOCKING
CHARACTER ACTING
PACING
EDITING
LIGHTING
COLOUR SCRIPTING
AUDIO
TRANSITIONS
VISUAL CONTINUITY.

Use actual canonical characters.

Use Happi's current appearance
and equipment.

Do not substitute static story slides.

Prevent repeated story triggers.

==================================================
13. CAMPAIGN-WIDE NARRATIVE CONTINUITY
==================================================

Audit:

OPENING
CITADEL ARRIVAL
HUB
BOSS INTRODUCTIONS
BOSS DEFEATS
SECRET ENCOUNTERS
MID-CAMPAIGN REVELATIONS
TWIN FINALE
ENDING
NG+.

Verify:

STORY ORDER
CHARACTER CONTINUITY
ENVIRONMENTAL CHANGE
DIALOGUE
CINEMATIC TRIGGERS
SAVE/LOAD
SKIP/RESUME
MULTIPLAYER BEHAVIOUR.

No repeated story beats.

No disconnected narrative states.

==================================================
14. ENVIRONMENT & CIVILIZATION REBUILD
==================================================

Audit all five combat biomes,
the Citadel, hub and secret locations.

Use modular asset production.

Research and construct individual:

COLUMNS
ARCHES
GATES
STAIRS
SCULPTURES
STONEWORK
METALWORK
VEGETATION
MACHINERY
FURNITURE
LIGHT SOURCES
INTERACTIVE PROPS.

Every component must have:

FUNCTION
MATERIAL
CONSTRUCTION
LORE
WEATHERING
LIGHT RESPONSE
ASCII DETAIL.

Assemble using existing Creator Forge.

==================================================
15. UI & INVENTORY ART DIRECTION
==================================================

Rebuild generic-looking UI components
through the existing UI architecture.

Audit:

TITLE
HERO CREATION
HUD
HEALTH/MANA
SKILLS
INVENTORY
EQUIPMENT
STASH
VENDOR
CRAFTING
ITEM TOOLTIPS
BESTIARY
MAP
PAUSE
SETTINGS
DEATH
VICTORY.

Research professional UI principles.

Use KIZUNA-specific materials,
typography, ornamentation and hierarchy.

Preserve accessibility and usability.

Do not create decorative clutter.

==================================================
16. LIGHTING, MATERIALS & ASCII
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Expand the current limited glyph system.

Evaluate:

32
64
128
256 GLYPH CANDIDATES.

Use material-aware glyph selection.

Differentiate:

STONE
METAL
WOOD
FABRIC
FUR
FEATHERS
FIRE
ICE
WATER
CRYSTAL
ARCANE.

Every light must have a source.

Avoid repetitive universal textures.

==================================================
17. PHYSICS & VISUAL SYNCHRONIZATION
==================================================

Unify:

38-DEGREE PROJECTION
WORLD SPACE
LOCAL SOCKETS
ANIMATION EVENTS
PROJECTILE MOTION
TELEGRAPHS
HITBOXES
DAMAGE
RENDER INTERPOLATION.

Use existing authoritative contracts.

Fix shared root causes.

Do not hide defects with arbitrary offsets.

==================================================
18. SOUND & MUSICAL IDENTITY
==================================================

Audit:

BOSS MOTIFS
BIOME MUSIC
WEAPON SOUNDS
SPELL SOUNDS
FOLEY
AMBIENCE
CINEMATIC AUDIO
UI FEEDBACK.

Ensure sound reflects:

MATERIAL
WEIGHT
DISTANCE
ENVIRONMENT
CHARACTER IDENTITY
NARRATIVE STATE.

Preserve original approved motifs.

==================================================
19. EXISTING ART LEDGER
==================================================

Record all research in the
existing permanent Art Ledger.

Link:

ARTIST RESEARCH
GAME REFERENCES
LORE FINDINGS
MATERIAL RESEARCH
SPELL REFERENCES
CINEMATIC RESEARCH
IMPLEMENTATION TASKS
VISUAL QA RESULTS.

Do not create another ledger.

==================================================
20. FULL GAME AUDIT MATRIX
==================================================

For every system classify:

WORKING
REGRESSED
PARTIAL
MISSING
DISCONNECTED
PLACEHOLDER
CREATOR_REVIEW.

Record:

SYSTEM
ASSET/FEATURE
CANONICAL_SOURCE
CURRENT_IMPLEMENTATION
DEFECT
ROOT_CAUSE
REQUIRED_CHANGE
DEPENDENCIES
TEST
APPROVAL_STATUS.

Do not claim complete from code alone.

==================================================
21. AUTONOMOUS IMPLEMENTATION
==================================================

After completing the source-grounded audit
and approving shared architectural contracts:

Begin safe authorized implementation.

Prioritize shared root causes.

Use the existing CMP dependency DAG.

Dispatch newly READY tasks immediately.

Do not repeatedly return to planning.

For each task:

PRESERVE BASELINE
→ IMPLEMENT
→ TARGETED TEST
→ RECORD GAMEPLAY
→ VIDEO ANALYZE
→ CHECK ENGINE TELEMETRY
→ REFINE
→ PERFORMANCE TEST
→ CHECKPOINT.

Major canonical redesigns require
creator approval before promotion.

==================================================
22. VIDEO COLD TESTING
==================================================

Every player-visible change requires
actual production gameplay verification.

Capture 30–60 seconds.

Inspect consecutive frames.

Compare:

ORIGINAL CREATOR VERSION
CURRENT PRODUCTION
IMPROVED CANDIDATE.

Verify:

ART
ANIMATION
PROJECTILES
TELEGRAPHS
COLLISION
LIGHTING
MATERIALS
UI
CINEMATICS
READABILITY.

Code PASS is not visual PASS.

==================================================
23. DUAL-PRODUCT RELEASE
==================================================

PRODUCT A:
KIZUNA COMPLETE EDITION.

PRODUCT B:
ANVIL2D CREATOR ENGINE.

The engine must remain reusable.

KIZUNA-specific lore must not
contaminate pure engine modules.

Preserve:

CHARACTER FORGE
ITEM FORGE
BOSS FORGE
CREATOR SANDBOX
PART CATALOG
KITBASH
SCULPT
PAINT
MATERIALS
ANIMATION
SAVE/EXPORT.

Both products require independent
release acceptance.

==================================================
24. MAXIMUM SAFE ASYNC EXECUTION
==================================================

Use actual available agent capacity.

Parallelize independent:

LORE RESEARCH
ITEM AUDIT
SPELL AUDIT
BOSS AUDIT
CINEMATIC AUDIT
ENVIRONMENT AUDIT
UI AUDIT
ANIMATION AUDIT
ENGINEERING
VISUAL QA.

One writer/file.
One integration owner.

No duplicate research.

No conflicting canonical changes.

Wait for genuine dependencies.

Checkpoint every verified task.

Avoid simultaneous GPU-heavy jobs
and full test suites.

==================================================
25. FLASH-LITE TASK CONTRACT
==================================================

Every task requires:

TASK_ID
PRODUCT
CANONICAL_SOURCE
ART_LEDGER_REFERENCE
EXACT_FILES
EXACT_FUNCTIONS
CURRENT_DEFECT
ROOT_CAUSE
IMPLEMENTATION_STEPS
EXPECTED_RENDER
TEST_COMMAND
VIDEO_SCENARIO
PASS_CRITERIA
ROLLBACK
DEPENDENCIES
NEXT_ACTION.

Tasks must be executable by
Flash-Lite 3.5 without guessing.

==================================================
26. REQUIRED DELIVERABLES
==================================================

Create/update canonical:

KIZUNA_UNIVERSE_CANON_AUDIT.md
KIZUNA_NAME_MIGRATION_MATRIX.md
KIZUNA_233_ITEM_RECONSTRUCTION.md
KIZUNA_SPELL_VISUAL_IDENTITY.md
KIZUNA_BOSS_LORE_PARITY.md
KIZUNA_CINEMATIC_RECONSTRUCTION.md
KIZUNA_WORLD_ART_DIRECTION.md
KIZUNA_UI_RECONSTRUCTION.md
KIZUNA_FULL_GAME_GAP_MATRIX.md
KIZUNA_AUTONOMOUS_IMPLEMENTATION_DAG.md

Reuse existing report locations.

Do not create competing master plans.

==================================================
27. FIRST IMPLEMENTATION BATCH
==================================================

A. CANON:
Reconcile Happi/Sahra names and
preserve save compatibility.

B. ITEMS:
Complete one Unique item's
lore, construction, artwork,
Special Spell and Forge workflow.

C. SPELLS:
Complete one Fireball from
cast to impact and recovery.

D. CHARACTER:
Complete Happi breathing,
locomotion and cloth motion.

E. BOSS:
Complete Ronin's original
weapon animation and contact.

F. ENVIRONMENT:
Complete one modular Citadel slice.

G. UI:
Complete one original inventory panel.

H. CINEMATIC:
Complete the Citadel arrival scene.

I. ENGINE:
Verify the same assets work in
Sandbox, production and a
non-KIZUNA project where applicable.

Require independent visual QA.

==================================================
28. COMPLETION GATES
==================================================

Use:

CANON_PASS
ART_PASS
ANIMATION_PASS
COMBAT_PASS
VISUAL_PASS
PERFORMANCE_PASS
SANDBOX_PASS
CREATOR_REVIEW
CREATOR_APPROVED
RELEASE_APPROVED.

No generic PASS.

Do not claim Gold prematurely.

==================================================
FINAL DIRECTIVE
==================================================

REBUILD KIZUNA AS ONE UNIVERSE.

PRESERVE MY ORIGINAL CREATIVE INTENT.

RECONCILE ALL NAMES AND LORE.

RECONSTRUCT ALL 233 ITEMS.

RECONCILE EVERY SPELL AND SKILL.

RESTORE ALL BOSS PERSONALITIES.

FINISH THE CINEMATICS.

MAKE CHARACTERS MOVE LIKE LIVING BEINGS.

MAKE ENVIRONMENTS BEAUTIFUL AND COMPLETE.

MAKE THE UI BELONG TO KIZUNA.

MAKE MATERIALS AND ASCII ART COHERENT.

FIX PHYSICS AND VISUAL SYNCHRONIZATION.

USE THE EXISTING ANVIL2D ENGINE.

DO NOT CREATE GENERIC REPLACEMENTS.

DO NOT SILENTLY CHANGE CANON.

IMPLEMENT → RECORD → COMPARE
→ REFINE → VERIFY → CHECKPOINT → NEXT.

DELIVER TWO COMPLETE,
COHERENT AND SHIPPABLE PRODUCTS:

KIZUNA COMPLETE EDITION.

ANVIL2D CREATOR ENGINE.
KIZUNA / ANVIL2D
P0 UNIVERSAL SCALE & PROPORTION RECONCILIATION

CREATOR DIRECTIVE:

Scaling remains a major unresolved problem.

Our player, bosses, mobs, projectiles,
Drop Skills, items, environments,
backgrounds, telegraphs and effects
do not consistently share one scale.

Fix this at the engine-contract level.

Do not manually resize hundreds of assets
to conceal underlying projection defects.

Do not rebuild the engine.

==================================================
1. AUDIT EXISTING SCALE CONTRACTS
==================================================

Inspect:

projection_38deg.mjs
scale_projection_contract.mjs
attack_spatial_contract.mjs
attack_trajectory_contract.mjs
attack_execution_record.mjs
three_world_scenes.mjs
arena_renderer.mjs
kpack_streamer.mjs
glb_ascii_loader.mjs
ascii_rasterizer_128.mjs
hero_avatar_rig.mjs
boss_director.mjs
player_projectiles_and_skills.mjs

Verify actual paths and implementations.

Document every existing scale constant.

Identify conflicting scale authorities.

==================================================
2. DEFINE ONE WORLD SCALE
==================================================

Reuse existing:

WORLD_UNIT_PX
WORLD_SCALE
BAKE_PITCH_DEG
FLOOR_SQUASH
HEIGHT_SCALE
ENTITY_SCALE_PROFILES.

Define explicit units for:

WORLD POSITION
BODY HEIGHT
BODY WIDTH
COLLISION RADIUS
PROJECTILE RADIUS
WEAPON REACH
SPRITE DIMENSIONS
ENVIRONMENT GEOMETRY
ELEVATION Z.

Do not mix screen pixels,
world units and model units.

==================================================
3. PLAYER SCALE AUTHORITY
==================================================

Use canonical Happi artwork as
the primary gameplay scale reference.

Record:

BODY HEIGHT
BODY WIDTH
GROUND FOOTPRINT
COLLISION RADIUS
WEAPON REACH
SPRITE BOUNDS
CAMERA PRESENTATION.

Preserve character proportions.

Do not resize Happi to compensate
for incorrectly scaled projectiles.

==================================================
4. BOSS & MOB PROPORTIONS
==================================================

Audit every boss and mob.

Compare against Happi.

Verify:

BODY SCALE
LIMB PROPORTIONS
GROUND FOOTPRINT
COLLISION HULL
SPRITE BOUNDS
WEAPON SCALE
ATTACK REACH
SHADOW SIZE
ANIMATION DISPLACEMENT.

Use canonical boss-specific proportions.

Large bosses must feel physically large.

Small bosses must retain their identities.

==================================================
5. PROJECTILE SCALE
==================================================

Audit every canonical boss attack,
player projectile and Drop Skill.

Measure:

PROJECTILE WIDTH
PROJECTILE HEIGHT
COLLISION RADIUS
TRAIL WIDTH
IMPACT RADIUS
LIGHT RADIUS
PLAYER-RELATIVE SCALE
BOSS-RELATIVE SCALE.

Distinguish:

ORDINARY PROJECTILES
HEAVY PROJECTILES
METEORS
BEAMS
NOVA WAVES
PERSISTENT AOES
ENVIRONMENTAL HAZARDS.

Do not globally shrink every projectile.

Size must follow the intended mechanic
and original creator artwork.

==================================================
6. PROJECTILE VISUAL VS HITBOX
==================================================

For every projectile verify:

VISIBLE CORE
DECORATIVE FLAMES/PARTICLES
ACTUAL COLLISION VOLUME
TRAIL
SPLASH RADIUS
TELEGRAPH.

Decorative effects may extend beyond
the damaging collision volume.

The dangerous region must remain clear.

Do not assume the entire VFX silhouette
is necessarily the hitbox.

==================================================
7. ENVIRONMENT SCALE
==================================================

Audit:

CITADEL
STAIRS
DOORS
GATES
COLUMNS
ARCHES
BRIDGES
RAILINGS
FURNITURE
VEGETATION
INTERACTIVE PROPS
ARENA BOUNDARIES.

Verify dimensions relative to Happi.

Check:

WALKABLE SPACE
CLEARANCE
OBSTACLE COLLISION
CAMERA FRAMING
INTERACTION DISTANCE
VISUAL DEPTH.

Do not let architecture dwarf characters
without deliberate artistic purpose.

==================================================
8. 38-DEGREE PROJECTION
==================================================

Preserve canonical projection:

SCREEN_X = WORLD_X - CAMERA_X

SCREEN_Y =
WORLD_Y * sin(38 degrees)
- WORLD_Z * cos(38 degrees)
- CAMERA_Y.

Verify:

NO DOUBLE SQUASH
NO MISSING SQUASH
NO INCORRECT HEIGHT OFFSET
NO CAMERA SCALE MISMATCH
NO WRONG SPRITE ANCHOR.

Test all eight facing directions.

==================================================
9. 3D / KPACK / WEBGL PARITY
==================================================

Compare the same asset through:

SOURCE GLB
FORGE PREVIEW
ASCII BAKE
KPACK
WEBGL RENDER
PRODUCTION GAMEPLAY.

Verify:

IDENTICAL PROPORTIONS
GROUND ANCHOR
SOCKET POSITION
WEAPON SCALE
ANIMATION SCALE
COLLISION ALIGNMENT.

Do not allow the asset pipeline
to silently change physical scale.

==================================================
10. CAMERA & BACKGROUND SCALE
==================================================

Audit:

CAMERA ZOOM
VIEWPORT SIZE
ORTHOGRAPHIC FRUSTUM
BACKGROUND GEOMETRY
PARALLAX
DEPTH SORTING
WORLD-TO-SCREEN PROJECTION.

Characters must remain visually integrated
with their environment.

Prevent backgrounds from looking
like unrelated oversized scenery.

==================================================
11. TELEGRAPH SCALE
==================================================

Telegraph geometry must correspond
to the actual future damage region.

Verify:

CIRCLE
ELLIPSE
CAPSULE
CONE
SWEPT WEAPON
RING
LINE
PERSISTENT FIELD.

Do not derive warning dimensions
from decorative sprite bounds.

Use authoritative collision geometry.

==================================================
12. ANIMATION SCALE
==================================================

Audit:

ROOT MOTION
FOOT PLANTING
STEP LENGTH
WEAPON REACH
LUNGE DISTANCE
DASH DISTANCE
KNOCKBACK
SECONDARY MOTION.

Movement must remain proportional
to the character's actual body dimensions.

No skating.

No oversized weapon sweeps.

No disconnected animation offsets.

==================================================
13. UNIVERSAL SCALE DIAGNOSTICS
==================================================

Use existing Sandbox diagnostics.

Display:

WORLD GRID
PLAYER HEIGHT REFERENCE
GROUND FOOTPRINTS
COLLISION HULLS
SPRITE BOUNDS
PROJECTILE BOUNDS
WEAPON REACH
TELEGRAPH REGIONS
HEIGHT Z
GROUND PROJECTION.

Do not create another disconnected tool.

==================================================
14. AUTOMATED SCALE VALIDATION
==================================================

Add tests for:

GLB → KPACK scale preservation
FORGE → PRODUCTION parity
WORLD → SCREEN projection
PROJECTILE → COLLISION correspondence
WEAPON SOCKET alignment
BOSS/PLAYER relative proportions
CAMERA ZOOM invariance
ALL EIGHT FACINGS.

Use measured tolerances derived
from actual world units.

Do not invent arbitrary global ratios.

==================================================
15. VISUAL SCALE COLD TEST
==================================================

Record 30–60 seconds of actual gameplay.

Include:

HAPPI
SMALL MOB
STANDARD MOB
LARGE BOSS
ORDINARY PROJECTILE
HEAVY PROJECTILE
METEOR
TELEGRAPH
ENVIRONMENTAL STRUCTURE.

Compare at normal gameplay camera distance.

Inspect:

PROPORTIONS
READABILITY
DEPTH
CONTACT
ANIMATION
PROJECTILE SIZE
ENVIRONMENTAL SCALE.

Use engine traces for exact geometry.

==================================================
16. REFERENCE GAME RESEARCH
==================================================

Study scale relationships from:

DIABLO II RESURRECTED
PATH OF EXILE
PATH OF EXILE 2
DOTA 2
WORLD OF WARCRAFT
STARCRAFT II
SECRET OF MANA
CHRONO TRIGGER
FINAL FANTASY PIXEL REMASTERS.

Investigate:

CHARACTER-TO-WORLD SCALE
BOSS-TO-PLAYER SCALE
PROJECTILE-TO-PLAYER SCALE
WEAPON REACH
VFX EXAGGERATION
CAMERA DISTANCE
COLLISION READABILITY.

Extract transferable principles.

Do not copy exact asset dimensions.

==================================================
17. ART LEDGER INTEGRATION
==================================================

Record scale research and findings
in the existing Art Ledger.

For every affected asset record:

ASSET_ID
CANONICAL_SOURCE
WORLD_DIMENSIONS
RENDERED_DIMENSIONS
COLLISION_DIMENSIONS
REFERENCE_COMPARISON
SCALE_DEFECT
ROOT_CAUSE
REQUIRED_CORRECTION
VISUAL_TEST
APPROVAL_STATUS.

No competing scale database.

==================================================
18. IMPLEMENTATION PRIORITY
==================================================

First repair shared:

WORLD UNIT CONTRACT
PROJECTION
CAMERA
SOCKET TRANSFORMS
ASSET IMPORT SCALE
KPACK BAKE SCALE
RENDER SCALE
COLLISION SCALE.

Then calibrate individual assets.

Do not reverse this order.

==================================================
19. AUTONOMOUS EXECUTION
==================================================

Neon audits and researches.

Helium owns shared architecture.

Flash-Lite executes atomic tasks.

Use maximum safe asynchronous agents.

One writer/file.
One integration owner.

No duplicate research.

Checkpoint every verified repair.

After every change:

IMPLEMENT
→ TEST
→ RECORD
→ VIDEO ANALYZE
→ COMPARE
→ VERIFY
→ CHECKPOINT.

==================================================
20. ACCEPTANCE
==================================================

Require:

- one authoritative world scale
- correct 38-degree projection
- preserved character proportions
- correct boss/player scale
- attack-specific projectile scale
- accurate telegraph dimensions
- correct environment proportions
- Forge/production scale parity
- no visual/collision mismatch
- no approved-art degradation
- no performance regression.

FINAL DIRECTIVE:

EVERYTHING MUST BELONG
TO THE SAME PHYSICAL WORLD.

HAPPI DEFINES THE HUMAN-SCALE REFERENCE.

BOSSES HAVE CANONICAL PROPORTIONS.

PROJECTILES HAVE ATTACK-SPECIFIC SCALE.

ENVIRONMENTS HAVE BELIEVABLE DIMENSIONS.

TELEGRAPHS REPRESENT ACTUAL DANGER.

ANIMATION MUST MATCH BODY SCALE.

WEBGL, KPACK, GLB AND FORGE
MUST AGREE ON THE SAME TRANSFORMS.

FIX SHARED SCALE CONTRACTS FIRST.

THEN REFINE INDIVIDUAL ASSETS.

PRESERVE ORIGINAL CREATOR ART.

IMPLEMENT → RECORD → COMPARE
→ VERIFY → CHECKPOINT → NEXT.

ANVIL2D — GLOBAL ARCHITECTURE & WORLDBUILDING
P0 MASTER ART DEPARTMENT EXPANSION

MODE:
AUDIT → HISTORICAL RESEARCH
→ CONSTRUCTION ANALYSIS
→ ARTISTIC SYNTHESIS
→ MODULAR ASSET DESIGN
→ FORGE IMPLEMENTATION
→ VISUAL VERIFICATION

CREATOR DIRECTIVE:

Build an extensive architectural research
library covering human architecture
throughout recorded history.

Research every inhabited continent.

Cover every country where reliable
architectural evidence is available.

Include historical civilizations,
Indigenous architectural traditions,
regional variations and modern movements.

Then extend the research into:

FANTASY
SCIENCE FICTION
WUXIA
XIANXIA
ANIME
LIGHT NOVELS
VIDEO GAME ENVIRONMENTS.

Integrate everything into our EXISTING
Master Art Department Skill and Art Ledger.

DO NOT CREATE ANOTHER ENGINE.

DO NOT CREATE ANOTHER FORGE.

DO NOT CREATE A COMPETING ART BIBLE.

==================================================
1. AUDIT EXISTING RESEARCH
==================================================

Inspect:

Master Art Department Skill
Living Art Direction Skill
Universe Art Bible
Existing Art Ledger
Architectural research files
Nano Banana pipeline
Creator Forge
Part Catalog
Modular environment systems.

Identify completed research.

Preserve existing findings.

Research missing subjects only.

==================================================
2. GLOBAL GEOGRAPHIC COVERAGE
==================================================

Build a country-by-country research index.

Cover:

AFRICA
EUROPE
ASIA
NORTH AMERICA
SOUTH AMERICA
OCEANIA.

Include relevant Indigenous traditions
and transregional civilizations.

Research Antarctica separately
for modern scientific architecture.

Do not force modern national borders
onto historical civilizations.

Use geographical and historical
classification where appropriate.

==================================================
3. HISTORICAL PERIOD COVERAGE
==================================================

Research:

PREHISTORIC CONSTRUCTION
ANCIENT CIVILIZATIONS
CLASSICAL ANTIQUITY
LATE ANTIQUITY
EARLY MEDIEVAL
HIGH MEDIEVAL
LATE MEDIEVAL
EARLY MODERN
RENAISSANCE
BAROQUE
ROCOCO
NEOCLASSICAL
INDUSTRIAL REVOLUTION
ART NOUVEAU
ART DECO
MODERNISM
BRUTALISM
POSTMODERNISM
CONTEMPORARY ARCHITECTURE.

Use region-specific historical periods
where European classifications do not fit.

==================================================
4. RESEARCH ARCHITECTURAL TRADITIONS
==================================================

Study documented examples including:

EGYPTIAN
NUBIAN
AKSUMITE
ETHIOPIAN
SWAHILI COASTAL
SAHELIAN EARTH ARCHITECTURE
YORUBA
BENIN
GREAT ZIMBABWE

GREEK
ROMAN
BYZANTINE
ROMANESQUE
GOTHIC
RENAISSANCE
BAROQUE
OTTOMAN
MUGHAL
PERSIAN
ISLAMIC REGIONAL TRADITIONS

CHINESE
JAPANESE
KOREAN
TIBETAN
HIMALAYAN
INDIAN TEMPLE ARCHITECTURE
SOUTHEAST ASIAN TEMPLE COMPLEXES

MESOAMERICAN
MAYA
AZTEC
ANDEAN
INCA
PUEBLO
MISSISSIPPIAN
FIRST NATIONS REGIONAL TRADITIONS

POLYNESIAN
MELANESIAN
MICRONESIAN
MAORI
ABORIGINAL AUSTRALIAN
TORRES STRAIT ISLANDER TRADITIONS.

Treat each as a starting research domain.

Investigate local differences.

Do not flatten cultures into stereotypes.

==================================================
5. ARCHITECTURAL TYPOLOGIES
==================================================

Research:

CITADELS
FORTRESSES
CASTLES
CATHEDRALS
TEMPLES
SHRINES
MONASTERIES
PALACES
TOMBS
PYRAMIDS
TOWERS
BRIDGES
AQUEDUCTS
GARDENS
COURTYARDS
MARKETS
WORKSHOPS
HOUSES
FARMS
PORTS
CITIES
UNDERGROUND STRUCTURES
MILITARY INSTALLATIONS
INDUSTRIAL BUILDINGS.

For each identify:

PURPOSE
HISTORICAL CONTEXT
MATERIALS
CONSTRUCTION
STRUCTURAL SYSTEM
SPATIAL ORGANIZATION
ORNAMENTATION
LIGHTING
ENVIRONMENTAL RESPONSE.

==================================================
6. STUDY HOW BUILDINGS ARE MADE
==================================================

Research:

FOUNDATIONS
LOAD PATHS
COLUMNS
BEAMS
ARCHES
VAULTS
DOMES
TRUSSES
BUTTRESSES
WALLS
ROOFS
FLOORS
STAIRS
DOORS
WINDOWS
JOINERY
MASONRY
CARVING
METAL CONNECTIONS
DRAINAGE
VENTILATION
WATER MANAGEMENT.

Study construction sequences.

Understand what supports what.

Avoid decorative geometry that
contradicts structural logic.

==================================================
7. HISTORICAL MATERIALS
==================================================

Research:

STONE
MARBLE
GRANITE
LIMESTONE
SANDSTONE
BRICK
ADOBE
RAMMED EARTH
TIMBER
BAMBOO
THATCH
CERAMICS
GLASS
IRON
BRONZE
COPPER
STEEL
PLASTER
MORTAR
TEXTILES.

Study:

MANUFACTURING
CRAFTSMANSHIP
WEATHERING
EROSION
REPAIR
PATINATION
SURFACE TEXTURE
LIGHT RESPONSE.

Translate material properties into
Anvil2D's material-aware ASCII system.

==================================================
8. ARCHITECTURAL DETAIL LIBRARY
==================================================

Research individual components:

COLUMN BASES
SHAFTS
CAPITALS
ARCHES
KEYSTONES
CORNICES
MOULDINGS
FRIEZES
RELIEFS
SCULPTURES
TRACERY
MOSAICS
TILES
ROOF DETAILS
STAIR NOSINGS
RAILINGS
HINGES
LOCKS
DOOR HANDLES
WINDOW FRAMES
BRAZIERS
LANTERNS
DRAINAGE SPOUTS
ORNAMENTAL METALWORK.

Each component must have its own
documented construction and purpose.

==================================================
9. ARCHITECTURAL COMPOSITION
==================================================

Research:

PROPORTION
SYMMETRY
ASYMMETRY
RHYTHM
HIERARCHY
AXES
COURTYARDS
THRESHOLDS
PROCESSIONAL SPACE
VERTICALITY
HUMAN SCALE
LIGHT
SHADOW
MATERIAL CONTRAST
LANDSCAPE INTEGRATION.

Study how architecture creates:

WONDER
SAFETY
POWER
MYSTERY
INTIMACY
AWE
TENSION
BELONGING.

==================================================
10. CLIMATE & GEOGRAPHY
==================================================

Research how architecture responds to:

DESERTS
RAINFORESTS
MOUNTAINS
COASTS
RIVER VALLEYS
TUNDRA
TEMPERATE FORESTS
TROPICAL REGIONS
VOLCANIC REGIONS
ARID PLATEAUS.

Study:

LOCAL MATERIALS
THERMAL MASS
VENTILATION
SHADE
WATER MANAGEMENT
SNOW LOADS
WIND
EARTHQUAKES
FOUNDATION CONDITIONS.

Use physical logic in fantasy environments.

==================================================
11. ARCHITECTURAL ARTISTS & DESIGNERS
==================================================

Research influential architects,
craftspeople and designers worldwide.

Include:

Antoni Gaudi
Frank Lloyd Wright
Zaha Hadid
Tadao Ando
Kengo Kuma
Hassan Fathy
Francis Kere
Lina Bo Bardi
Luis Barragan
Carlo Scarpa
Santiago Calatrava
Eileen Gray
Jeanne Gang
Kazuyo Sejima
Wang Shu
Balkrishna Doshi.

Study actual buildings and methods.

Research additional regional architects
rather than treating this as a complete list.

Extract transferable principles.

Do not copy signature buildings.

==================================================
12. WUXIA ARCHITECTURE
==================================================

Research architectural environments
associated with wuxia storytelling.

Study:

MARTIAL SECT COMPOUNDS
MOUNTAIN MONASTERIES
COURTYARDS
TRAINING HALLS
PAVILIONS
BRIDGES
GARDENS
FORTIFIED ESTATES
HISTORICAL TOWNS
INNS
SCHOLAR RESIDENCES.

Distinguish historical architecture
from fictional genre conventions.

Study how spaces support:

MARTIAL MOVEMENT
DUELS
VERTICAL CHOREOGRAPHY
ROOFTOP MOVEMENT
CINEMATIC COMPOSITION.

==================================================
13. XIANXIA ARCHITECTURE
==================================================

Research fictional architectural
conventions from cultivation fantasy.

Study:

FLOATING PALACES
CELESTIAL CITIES
SPIRITUAL MOUNTAINS
CULTIVATION SECTS
ALCHEMY HALLS
SWORD PAVILIONS
ANCIENT RUINS
IMMORTAL REALMS
SUPERNATURAL TEMPLES.

Identify how these environments
communicate power and progression.

Distinguish fantasy invention
from historical religious traditions.

Adapt principles to original KIZUNA lore.

==================================================
14. SCIENCE FICTION ARCHITECTURE
==================================================

Research:

RETROFUTURISM
SOLARPUNK
CYBERPUNK
BIOPUNK
SPACE OPERA
INDUSTRIAL SCI-FI
BIOMECHANICAL ARCHITECTURE
ANCIENT ADVANCED TECHNOLOGY
SPACE HABITATS
MEGASTRUCTURES
SPECULATIVE CIVILIZATIONS.

Study:

ENERGY
STRUCTURE
MATERIALS
MAINTENANCE
TRANSPORTATION
LIFE SUPPORT
MANUFACTURING
ENVIRONMENTAL CONTROL.

Fantasy technology must have
internally consistent rules.

==================================================
15. ANIME & LIGHT NOVEL ENVIRONMENTS
==================================================

Research environment design from:

STUDIO GHIBLI
KYOTO ANIMATION
PRODUCTION I.G
BONES
MADHOUSE
UFOTABLE
STUDIO TRIGGER.

Study:

BACKGROUND PAINTING
ARCHITECTURAL DETAIL
COLOUR SCRIPTING
LIGHTING
ATMOSPHERE
ENVIRONMENTAL ANIMATION
CAMERA COMPOSITION
STORYTELLING THROUGH SPACE.

Research actual production methods.

Do not copy existing fictional locations.

==================================================
16. VIDEO GAME ARCHITECTURE
==================================================

Study environments from:

DARK SOULS
ELDEN RING
FINAL FANTASY
CHRONO TRIGGER
SECRET OF MANA
WORLD OF WARCRAFT
WARCRAFT III
DIABLO II
PATH OF EXILE
PATH OF EXILE 2
STARCRAFT II
STARDew VALLEY
DOTA 2.

Research:

WORLD SCALE
LEVEL COMPOSITION
ENVIRONMENTAL STORYTELLING
ARCHITECTURAL READABILITY
MATERIAL DETAIL
MODULAR ASSET DESIGN
LIGHTING
NAVIGATION
COLLISION
CAMERA
PERFORMANCE.

==================================================
17. MODULAR ASSET DECOMPOSITION
==================================================

For each researched structure,
identify reusable components.

Example:

CITADEL ENTRANCE:

FOUNDATION
STAIRS
GATE
DOOR
ARCH
COLUMN
CAPITAL
RAILING
BRAZIER
SCULPTURE
STONEWORK
METALWORK
VEGETATION
PORTAL MECHANISM.

Design components individually.

Do not generate the whole environment
as one flattened concept image.

==================================================
18. NANO BANANA COMPONENT RESEARCH
==================================================

Use Nano Banana for:

ARCHITECTURAL CONCEPTS
COMPONENT STUDIES
MATERIAL STUDIES
MULTIPLE VIEWS
SURFACE DETAILS
COLOUR STUDIES
ORNAMENT CANDIDATES.

Generated images are references
or editable candidate assets.

They are not automatically
production-ready 3D geometry.

Use existing Creator Forge for assembly.

==================================================
19. KIZUNA ARCHITECTURAL IDENTITY
==================================================

KIZUNA begins in a beautiful,
colourful, living fantasy world.

Darkness emerges gradually.

The Citadel should communicate:

ANCIENT HISTORY
CRAFTSMANSHIP
WONDER
MYSTERY
SUPERNATURAL POWER
CIVILIZATIONAL IDENTITY.

Do not make every structure
black, gold, rigid or symmetrical.

Use expressive organic forms.

Preserve established lore.

==================================================
20. ASCII ARCHITECTURAL TRANSLATION
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Apply:

MATERIAL-SPECIFIC GLYPHS
CONTOUR-FOLLOWING STROKES
STONE HATCHING
WOOD GRAIN
METAL REFLECTIONS
CARVED ORNAMENT
WEATHERING
SURFACE DEPTH
LIGHTING
SHADOWS.

Avoid repetitive universal glyph textures.

Preserve visual stability during movement.

==================================================
21. ARCHITECTURAL SCALE
==================================================

Use canonical Happi proportions
as the human-scale reference.

Verify:

DOOR HEIGHT
STAIR DIMENSIONS
RAILING HEIGHT
COLUMN PROPORTIONS
BRIDGE CLEARANCE
ROOM SIZE
NAVIGATION
COLLISION
CAMERA FRAMING.

Preserve 38-degree projection.

Do not use arbitrary visual scaling.

==================================================
22. ART LEDGER INTEGRATION
==================================================

Record all research in the
EXISTING permanent Art Ledger.

Every record requires:

REGION
COUNTRY/LOCATION
CIVILIZATION
HISTORICAL_PERIOD
ARCHITECTURAL_STYLE
STRUCTURE
MATERIALS
CONSTRUCTION
COMPONENTS
ARTISTIC_PRINCIPLES
SOURCE
IMAGE_REFERENCE
KIZUNA_APPLICATION
CONFIDENCE
IMPLEMENTATION_STATUS.

Do not create a competing ledger.

==================================================
23. RESEARCH COVERAGE MATRIX
==================================================

Maintain:

CONTINENT
REGION
COUNTRY
HISTORICAL_PERIOD
ARCHITECTURAL_TRADITION
STRUCTURE_TYPE
RESEARCH_STATUS
SOURCE_COUNT
EVIDENCE_QUALITY
KIZUNA_RELEVANCE.

Statuses:

NOT_STARTED
IN_PROGRESS
VALIDATED
BLOCKED
NOT_APPLICABLE.

Do not claim every country or
historical period was researched
unless evidence supports it.

==================================================
24. MASTER ART DEPARTMENT SKILL
==================================================

Extend the existing Art Department Skill.

Add reference modules for:

GLOBAL_ARCHITECTURAL_HISTORY
REGIONAL_ARCHITECTURE
HISTORICAL_CONSTRUCTION
ARCHITECTURAL_MATERIALS
ORNAMENT_AND_CRAFT
CLIMATE_RESPONSIVE_DESIGN
WUXIA_ARCHITECTURE
XIANXIA_ARCHITECTURE
SCI_FI_ARCHITECTURE
ANIME_ENVIRONMENT_ART
GAME_ARCHITECTURE
MODULAR_ASSET_DESIGN.

Keep SKILL.md concise.

Detailed research belongs in references.

==================================================
25. RESEARCH QUALITY
==================================================

Use:

UNESCO WORLD HERITAGE
ICOMOS
NATIONAL HERITAGE INSTITUTIONS
MUSEUM COLLECTIONS
ARCHITECTURAL ARCHIVES
ACADEMIC PUBLICATIONS
HISTORICAL BUILDING SURVEYS.

Document actual buildings.

Include dates, materials,
construction and context.

Separate verified history
from artistic interpretation.

==================================================
26. AUTONOMOUS RESEARCH
==================================================

Use maximum safe available agents.

Assign non-overlapping geographic
and historical research domains.

One shared Art Ledger.

One writer/file.
One integration owner.

No duplicate research.

Checkpoint completed regions.

Use bounded research batches.

Do not overload Studio AI context.

==================================================
27. FIRST IMPLEMENTATION CALIBRATION
==================================================

Apply research to one modular
KIZUNA Citadel entrance slice.

Design:

ONE COLUMN FAMILY
ONE ARCH FAMILY
ONE GATE
ONE STAIR SECTION
ONE SCULPTURAL ELEMENT
ONE LIGHT FIXTURE
ONE VEGETATION GROUP
ONE PORTAL COMPONENT.

Each must be individually editable.

Assemble using existing Forge.

Render through actual Anvil2D.

Compare against current Citadel.

==================================================
28. VISUAL COLD TEST
==================================================

After approved implementation:

Record 30–60 seconds of actual gameplay.

Evaluate:

ARCHITECTURAL QUALITY
MATERIALS
LIGHTING
DEPTH
SCALE
ORGANIC DETAIL
ASCII VARIETY
WORLD COHERENCE
PLAYER NAVIGATION
PERFORMANCE.

Do not approve from concept art alone.

==================================================
29. DELIVERABLES
==================================================

Update existing Art Ledger.

Update Master Art Department Skill.

Produce:

GLOBAL_ARCHITECTURE_RESEARCH.md
ARCHITECTURE_COVERAGE_MATRIX.md
HISTORICAL_CONSTRUCTION_LIBRARY.md
ARCHITECTURAL_COMPONENT_CATALOG.md
FANTASY_ARCHITECTURE_RESEARCH.md
KIZUNA_ARCHITECTURAL_ART_DIRECTION.md
MODULAR_CITADEL_IMPLEMENTATION_PLAN.md

Include cited text and images.

No fabricated historical claims.

No duplicate master plans.

==================================================
FINAL DIRECTIVE
==================================================

RESEARCH ARCHITECTURE THROUGHOUT HISTORY.

RESEARCH EVERY INHABITED CONTINENT.

COVER COUNTRIES AND REGIONS
AS THOROUGHLY AS EVIDENCE PERMITS.

UNDERSTAND HOW BUILDINGS ARE CONSTRUCTED.

UNDERSTAND WHY THEY LOOK THE WAY THEY DO.

RESEARCH WUXIA, XIANXIA,
SCIENCE FICTION, ANIME AND LIGHT NOVELS.

DESIGN INDIVIDUAL COMPONENTS.

ASSEMBLE ORIGINAL KIZUNA ENVIRONMENTS.

MAKE THE WORLD BEAUTIFUL,
BELIEVABLE, ORGANIC AND ALIVE.

PRESERVE OUR ENGINE AND FORGES.

PRESERVE 1,152,000 ASCII CELLS.

AUDIT → RESEARCH → DESIGN
→ BUILD → RENDER → VIDEO VERIFY.

DELIVER A PERMANENT GLOBAL
ARCHITECTURE RESEARCH DIVISION
FOR ANVIL2D AND FUTURE GAMES.

The most important research distinction

I would have Neon classify architecture into four layers:

Layer	What it teaches Anvil2D
Historical construction	How structures physically stand and function
Artistic craftsmanship	How materials, ornamentation, sculpture, and colour make them beautiful
Cultural and environmental context	Why different civilizations developed different architectural forms
Fantasy and science-fiction interpretation	How to create original structures that remain internally believable

For example, a xianxia-inspired floating palace might borrow the structural vocabulary of historical East Asian architecture, but its supernatural suspension system would need original fictional rules.

Likewise, a KIZUNA Citadel can incorporate organic sculptural forms and ancient machinery without becoming a random combination of unrelated historical buildings.

My recommendation

Make the global architecture library a permanent research resource, but begin implementation with one complete Citadel entrance slice.

That provides a practical test of whether the research improves the actual game.

The research should answer:

What is the object?
How is it constructed?
Why does it look that way?
How does it age and respond to light?
How can it be built using the existing Forge?
How should its materials translate into painterly ASCII?
Does it improve KIZUNA's visual identity?

Main change: This expands your Art Department into a global architectural research division covering historical construction, materials, regional traditions, speculative architecture, and modular environment production, while preserving the existing Anvil2D pipeline and requiring real gameplay verification.
ANVIL2D: Global Masters of Architecture Research
From Gaudí to Gothic, Baroque, Brutalism, African, Swiss, Filipino, and Contemporary Architecture
Yes. Let's expand the existing Master Art Department Skill into a serious architectural research department.

I want it to study not just famous architects and buildings, but how they designed, calculated, constructed, decorated, illuminated, and organized their architecture.

This is particularly important for KIZUNA because the Citadel currently suffers from repetitive columns, generic geometry, excessive symmetry, and insufficient craftsmanship.

The research should help us create environments that feel designed by civilizations, not assembled from primitive shapes.

1. Architectural masters to prioritize
These are starting points for research, not a complete global inventory.

Region / movement	Architects and designers to research
Catalan Modernisme / organic architecture	Antoni Gaudí, Lluís Domènech i Montaner, Josep Puig i Cadafalch
Medieval Gothic / Gothic Revival	Medieval master masons, Villard de Honnecourt, Eugène Viollet-le-Duc, A.W.N. Pugin, George Gilbert Scott
Baroque / Rococo	Gian Lorenzo Bernini, Francesco Borromini, Guarino Guarini, Balthasar Neumann, Johann Balthasar Fischer von Erlach
Romantic / Victorian	John Nash, Charles Barry, William Burges, Philip Webb, Richard Norman Shaw, William Morris
Brutalism	Le Corbusier, Alison and Peter Smithson, Paul Rudolph, Marcel Breuer, Denys Lasdun, Lina Bo Bardi
Swiss architecture	Peter Zumthor, Herzog & de Meuron, Le Corbusier, Robert Maillart, Heinz Isler, Mario Botta, Bernard Tschumi
African architecture	Francis Kéré, Mariam Issoufou Kamara, Hassan Fathy, Kunlé Adeyemi, David Adjaye, Christian Benimana
Filipino architecture	Leandro Locsin, Francisco Mañosa, Juan Nakpil, Pablo Antonio, Ildefonso P. Santos, Carlos Arguelles
Japanese architecture	Tadao Ando, Kengo Kuma, Kenzo Tange, Kisho Kurokawa, Kazuyo Sejima, Toyo Ito
South Asian architecture	Balkrishna Doshi, Charles Correa, Laurie Baker, Muzharul Islam, Yasmeen Lari
Latin American architecture	Luis Barragán, Oscar Niemeyer, Lina Bo Bardi, Rogelio Salmona, Eladio Dieste
Contemporary sculptural architecture	Zaha Hadid, Frank Gehry, Santiago Calatrava, Eero Saarinen, Jeanne Gang
Several examples are especially useful for your project:

Gaudí: The Sagrada Família demonstrates how natural forms, structural geometry, symbolism, and coloured light can work together.
sagradafamilia
Francis Kéré: Gando Primary School demonstrates how local materials, climate, construction, and community needs can shape architectural design.
pritzkerprize
Leandro Locsin: His work explores the relationship between massive forms and apparently floating volumes.
ncca
Swiss architecture: Herzog & de Meuron and Bernard Tschumi provide contrasting approaches to material expression, structural composition, and spatial experience.
admin
Brutalism: The movement is particularly relevant for studying exposed construction, material texture, mass, and scale, rather than simply making everything grey and rectangular.
riba
ANVIL2D — GLOBAL ARCHITECTURAL MASTERS
P0 MASTER ART DEPARTMENT RESEARCH EXPANSION

MISSION:

Expand our EXISTING Master Art Department Skill
with a comprehensive Global Architecture
and Architectural Masters Research Division.

Research major architects, master builders,
craftspeople, architectural movements,
historical civilizations and regional traditions.

Cover every inhabited continent and as many
countries and historical periods as reliable
evidence permits.

The research must explain how architecture
is designed, constructed and experienced.

Apply the findings to KIZUNA's existing
modular environment-production pipeline.

DO NOT create another Art Ledger.
DO NOT create another Art Department Skill.
DO NOT create another engine or Forge.
DO NOT overwrite approved creator assets.

==================================================
1. AUDIT EXISTING RESEARCH
==================================================

Read:

- Master Art Department Skill
- existing Global Architecture references
- permanent Art Ledger
- universe_art_bible.mjs
- existing Citadel art specifications
- modular asset libraries
- Creator Forge capabilities
- Nano Banana integration
- previous architectural research

Identify completed and missing research.

Extend existing files.

Avoid duplication.

==================================================
2. RESEARCH ARCHITECTURAL MASTERS
==================================================

Research the architects named in the
creator's architectural reference list.

Prioritize:

ANTONI GAUDI
PETER ZUMTHOR
HERZOG & DE MEURON
LE CORBUSIER
ZAHA HADID
FRANCIS KERE
MARIAM ISSOUFOU KAMARA
HASSAN FATHY
LEANDRO LOCSIN
FRANCISCO MANOSA
JUAN NAKPIL
PABLO ANTONIO
LINA BO BARDI
LUIS BARRAGAN
TADAO ANDO
KENGO KUMA
OSCAR NIEMEYER
FRANCESCO BORROMINI
GIAN LORENZO BERNINI
EUGENE VIOLLET-LE-DUC
A.W.N. PUGIN
ALISON AND PETER SMITHSON
PAUL RUDOLPH
MARCEL BREUER.

Expand beyond this list.

Include historically important
architects who are less internationally famous.

==================================================
3. ARCHITECT-BY-ARCHITECT RESEARCH
==================================================

For every architect examine:

BIOGRAPHY
HISTORICAL CONTEXT
CULTURAL CONTEXT
DESIGN PHILOSOPHY
INFLUENCES
MAJOR BUILDINGS
DESIGN PROCESS
DRAWINGS
MODELS
STRUCTURAL SYSTEMS
MATERIALS
CONSTRUCTION METHODS
ORNAMENTATION
LIGHTING
SPATIAL COMPOSITION
PROPORTIONS
RELATIONSHIP TO NATURE
INNOVATIONS
LEGACY.

Study at least three significant
buildings where accessible.

Record authoritative sources.

Distinguish documented methods
from visual interpretation.

==================================================
4. RESEARCH HISTORICAL MOVEMENTS
==================================================

Study:

ANCIENT ARCHITECTURE
CLASSICAL
BYZANTINE
ROMANESQUE
MEDIEVAL GOTHIC
RENAISSANCE
BAROQUE
ROCOCO
NEOCLASSICAL
ROMANTICISM
GOTHIC REVIVAL
VICTORIAN
ARTS AND CRAFTS
ART NOUVEAU
ART DECO
BAUHAUS
MODERNISM
BRUTALISM
METABOLISM
POSTMODERNISM
DECONSTRUCTIVISM
CONTEMPORARY ORGANIC ARCHITECTURE.

Distinguish movements from historical eras.

For example, Victorian architecture
contains multiple architectural styles.

==================================================
5. GLOBAL REGIONAL RESEARCH
==================================================

Research architecture from:

EUROPE
AFRICA
EAST ASIA
SOUTH ASIA
SOUTHEAST ASIA
CENTRAL ASIA
MIDDLE EAST
NORTH AMERICA
SOUTH AMERICA
OCEANIA.

Include Indigenous architectural traditions.

Research:

LOCAL MATERIALS
CLIMATE
CONSTRUCTION
CRAFTSMANSHIP
RELIGION
CULTURAL CONTEXT
GEOGRAPHY
TECHNOLOGY
ORNAMENTATION
SPATIAL ORGANIZATION.

Do not treat continents as single styles.

Do not force historical civilizations
into modern national boundaries.

==================================================
6. ARCHITECTURAL ENGINEERING
==================================================

Research how buildings physically work.

Study:

LOAD PATHS
FOUNDATIONS
COLUMNS
BEAMS
ARCHES
VAULTS
DOMES
BUTTRESSES
TRUSSES
SHELL STRUCTURES
CANTILEVERS
TENSILE STRUCTURES
MASONRY
JOINERY
REINFORCEMENT
MATERIAL STRENGTH
WEATHERING
DRAINAGE
VENTILATION.

Understand structural purpose
before adding decorative geometry.

==================================================
7. ARCHITECTURAL CRAFTSMANSHIP
==================================================

Research:

STONE CARVING
WOOD CARVING
MASONRY
SCULPTURE
STAINED GLASS
MOSAICS
CERAMICS
TILEWORK
IRONWORK
BRONZE CASTING
METAL INLAY
PLASTERWORK
PAINTED CEILINGS
ORNAMENTAL JOINERY
TEXTILE INTEGRATION
LANDSCAPE DESIGN.

Study individual construction details.

Every major object must have
believable material and assembly.

==================================================
8. ORGANIC ARCHITECTURE
==================================================

Study:

ANTONI GAUDI
FRANK LLOYD WRIGHT
FREI OTTO
HEINZ ISLER
SANTIAGO CALATRAVA
ZAHA HADID
KENGO KUMA.

Research:

NATURAL FORM
BRANCHING STRUCTURES
CATENARY SYSTEMS
RULED SURFACES
SHELL GEOMETRY
FLUID CONTOURS
STRUCTURAL RHYTHM
LIGHT
LANDSCAPE INTEGRATION.

Apply useful principles to
KIZUNA's organic visual direction.

Do not simply distort rectangular
buildings into random curves.

==================================================
9. BRUTALISM & MONUMENTAL ARCHITECTURE
==================================================

Study:

LE CORBUSIER
ALISON AND PETER SMITHSON
PAUL RUDOLPH
MARCEL BREUER
DENYS LASDUN
LINA BO BARDI
LEANDRO LOCSIN.

Research:

MASS
NEGATIVE SPACE
EXPOSED MATERIALS
STRUCTURAL EXPRESSION
CONCRETE TEXTURE
LIGHT/SHADOW
HUMAN SCALE
CANTILEVERS
SPATIAL CONTRAST.

Avoid treating Brutalism as
generic grey rectangular geometry.

==================================================
10. FILIPINO ARCHITECTURE
==================================================

Study:

LEANDRO LOCSIN
FRANCISCO MANOSA
JUAN NAKPIL
PABLO ANTONIO
ILDEFONSO P. SANTOS
CARLOS ARGUELLES.

Research historical Filipino architecture:

BAHAY KUBO
BAHAY NA BATO
REGIONAL VERNACULAR BUILDINGS
INDIGENOUS CONSTRUCTION
COLONIAL ARCHITECTURE
ART DECO
MODERNISM
NEOVERNACULAR DESIGN.

Study tropical climate adaptation,
material construction and regional identity.

==================================================
11. AFRICAN ARCHITECTURE
==================================================

Study:

FRANCIS KERE
MARIAM ISSOUFOU KAMARA
HASSAN FATHY
KUNLE ADEYEMI
DAVID ADJAYE
CHRISTIAN BENIMANA.

Also study historical traditions:

SAHELIAN EARTH ARCHITECTURE
NUBIAN
EGYPTIAN
ETHIOPIAN
AKSUMITE
SWAHILI
YORUBA
BENIN
GREAT ZIMBABWE
NORTH AFRICAN REGIONAL TRADITIONS.

Research construction and climate response.

Do not reduce African architecture
to one decorative vocabulary.

==================================================
12. SWISS ARCHITECTURE
==================================================

Study:

PETER ZUMTHOR
HERZOG & DE MEURON
LE CORBUSIER
MARIO BOTTA
ROBERT MAILLART
HEINZ ISLER
BERNARD TSCHUMI.

Investigate:

MATERIAL PRECISION
STONE
TIMBER
CONCRETE
STRUCTURAL INNOVATION
LIGHT
SPATIAL ATMOSPHERE
LANDSCAPE INTEGRATION
DETAILING.

Study actual construction drawings
where publicly available.

==================================================
13. GOTHIC, VICTORIAN & BAROQUE
==================================================

Research:

GOTHIC:
Rib vaults, pointed arches,
tracery, buttresses, stained glass.

VICTORIAN:
Gothic Revival, Arts and Crafts,
industrial iron/glass construction,
polychrome masonry and ornament.

BAROQUE:
Curved spatial composition,
dramatic lighting, theatrical movement,
sculpture and architectural integration.

ROMANTIC:
Picturesque composition, landscape,
ruins, emotional atmosphere and revivalism.

Understand differences in construction,
historical context and artistic purpose.

==================================================
14. FANTASY & SCI-FI INTERPRETATION
==================================================

Extend findings into:

WUXIA
XIANXIA
ANIME
LIGHT NOVELS
SCIENCE FICTION
FANTASY GAME ENVIRONMENTS.

Study how historical architecture
is adapted into fictional worlds.

Distinguish:

HISTORICAL FACT
GENRE CONVENTION
ORIGINAL DESIGN PROPOSAL.

Preserve KIZUNA's established lore.

==================================================
15. ARCHITECTURAL COMPONENT LIBRARY
==================================================

Decompose researched buildings into:

FOUNDATIONS
COLUMNS
CAPITALS
ARCHES
VAULTS
DOMES
STAIRS
GATES
WINDOWS
RAILINGS
SCULPTURES
ROOF STRUCTURES
STONEWORK
METALWORK
LIGHT FIXTURES
VEGETATION
ENVIRONMENTAL PROPS.

For every component document:

FUNCTION
MATERIAL
GEOMETRY
CONSTRUCTION
PROPORTIONS
ORNAMENTATION
WEATHERING
LIGHT RESPONSE
ASCII GRAMMAR.

==================================================
16. KIZUNA DESIGN SYNTHESIS
==================================================

Use researched principles to create
original KIZUNA architecture.

Preserve:

COLOURFUL LIVING WORLD
ORGANIC EXPRESSIVE FORMS
PAINTERLY ASCII
MEDIEVAL CRAFTSMANSHIP
MYSTICAL SCI-FI
ANCIENT SUPERNATURAL POWER
PROGRESSIVE DARKNESS.

Do not copy existing buildings.

Do not randomly combine cultures.

Each civilization must have its own
internally consistent design language.

==================================================
17. NANO BANANA & FORGE
==================================================

Use Nano Banana for:

INDIVIDUAL COMPONENT CONCEPTS
MATERIAL STUDIES
CONSTRUCTION REFERENCES
MULTIPLE VIEWS
COLOUR STUDIES
ORNAMENT CANDIDATES.

Assemble actual assets using
the existing Creator Forge.

Generated images are not automatically
production-ready 3D geometry.

Preserve editable source assets.

==================================================
18. ASCII ART TRANSLATION
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Research how architectural details
translate into:

MATERIAL-SPECIFIC GLYPHS
CONTOUR STROKES
STONE HATCHING
WOOD GRAIN
METAL REFLECTIONS
CARVED DETAIL
SHADOW
LIGHT
DEPTH
WEATHERING.

Avoid repetitive universal glyphs.

==================================================
19. SCALE & GAMEPLAY INTEGRATION
==================================================

Use canonical Happi proportions.

Preserve 38-degree projection.

Verify:

DOOR SCALE
STAIR SCALE
COLUMN SCALE
RAILING SCALE
ROOM DIMENSIONS
NAVIGATION
COLLISION
CAMERA FRAMING
PLAYER READABILITY.

Do not sacrifice gameplay for ornamentation.

==================================================
20. ART LEDGER INTEGRATION
==================================================

Record all research in the
EXISTING permanent Art Ledger.

For every architect/building record:

RECORD_ID
ARCHITECT
BUILDING
LOCATION
DATE
MOVEMENT
CULTURAL_CONTEXT
MATERIALS
STRUCTURE
CONSTRUCTION
ARTISTIC_TECHNIQUE
SOURCE
IMAGE_REFERENCE
KIZUNA_APPLICATION
CONFIDENCE
REVIEW_STATUS.

No competing research database.

==================================================
21. AUTONOMOUS RESEARCH
==================================================

Use maximum safe available agents.

Assign non-overlapping:

REGIONS
MOVEMENTS
ARCHITECTS
HISTORICAL PERIODS
CONSTRUCTION METHODS.

One writer/file.
One integration owner.

No duplicate research.

Checkpoint each verified batch.

Avoid overloading Studio AI context.

==================================================
22. FIRST CALIBRATION
==================================================

Create three original Citadel concepts
in the existing Forge:

A. ORGANIC STRUCTURAL CITADEL
B. HISTORICALLY CRAFTED CITADEL
C. SCULPTURAL MYSTICAL CITADEL.

Each must use individually designed
modular components.

Do not create three recolours
of the same geometry.

Render through actual Anvil2D.

Preserve 1,152,000 ASCII cells.

Compare at gameplay camera scale.

==================================================
23. VIDEO COLD TEST
==================================================

After approved implementation:

Record 30–60 seconds of actual gameplay.

Evaluate:

ARCHITECTURAL QUALITY
MATERIAL DETAIL
SCALE
LIGHTING
ORGANIC FORM
ASCII VARIETY
WORLD COHERENCE
NAVIGATION
PERFORMANCE.

Do not approve from concept images alone.

==================================================
24. REQUIRED DELIVERABLES
==================================================

Update existing:

MASTER ART DEPARTMENT SKILL
PERMANENT ART LEDGER
GLOBAL ARCHITECTURE REFERENCES.

Produce:

ARCHITECTURAL_MASTERS_RESEARCH.md
GLOBAL_ARCHITECTURE_MOVEMENTS.md
HISTORICAL_CONSTRUCTION_METHODS.md
ARCHITECTURAL_DETAIL_LIBRARY.md
KIZUNA_ARCHITECTURAL_SYNTHESIS.md
CITADEL_COMPONENT_WORKLIST.md
ARCHITECTURE_RESEARCH_COVERAGE.md

Include actual buildings, drawings,
images and citations.

Do not fabricate research.

==================================================
FINAL DIRECTIVE
==================================================

STUDY THE WORLD'S GREAT ARCHITECTS.

STUDY HISTORICAL MASTER BUILDERS.

STUDY HOW BUILDINGS ARE DESIGNED.

STUDY HOW THEY ARE CONSTRUCTED.

STUDY THEIR MATERIALS AND ORNAMENTS.

STUDY THEIR LIGHTING AND COMPOSITION.

LEARN FROM GAUDI, GOTHIC, BAROQUE,
ROMANTIC, VICTORIAN, BRUTALIST,
SWISS, AFRICAN, FILIPINO AND
GLOBAL ARCHITECTURAL TRADITIONS.

TRANSLATE THE LESSONS INTO
ORIGINAL KIZUNA ARCHITECTURE.

DESIGN INDIVIDUAL COMPONENTS.

ASSEMBLE THEM USING OUR EXISTING FORGE.

PRESERVE OUR ENGINE AND ARTWORK.

MAKE THE CITADEL BEAUTIFUL,
CRAFTED, ORGANIC AND ALIVE.

RESEARCH → DOCUMENT → DESIGN
→ CONSTRUCT → RENDER → VERIFY.
3. The architectural lessons I'd prioritize for KIZUNA
Architect	Most useful lesson
Antoni Gaudí	Organic forms can be structurally logical, not merely decorative
Peter Zumthor	Material, light, and spatial atmosphere can create emotional depth
Francis Kéré	Climate, local materials, and construction methods can shape beauty
Leandro Locsin	Massive structures can appear light through carefully designed proportions
Francisco Mañosa	Regional construction traditions can inform original contemporary architecture
Borromini	Curved geometry and spatial rhythm can create dramatic movement
Pugin	Ornamentation and structure should have a meaningful relationship
Herzog & de Meuron	Surface materials can become central to architectural identity

For KIZUNA, I would combine these lessons selectively rather than reproduce their signature buildings.

My recommendation

Start with the Citadel's columns, arches, stairs, and portal mechanism.

Those four systems dominate the visual composition you've been showing me.

Make each one structurally believable, individually detailed, materially distinctive, and aesthetically compelling.

Then assemble them into a coherent scene.

The goal is not a Citadel that looks like Gaudí plus Gothic plus Brutalism. It's a Citadel that feels like an original civilization designed and built it with the same level of artistic intention.

Main change: This makes global architectural masters, historical movements, engineering, craftsmanship, and regional traditions a permanent research responsibility of the existing Anvil2D Art Department, with findings translated into modular KIZUNA assets and verified through real gameplay.


KIZUNA / ANVIL2D
P0 COMPLETE GAME VISUAL RECONSTRUCTION
& PROFESSIONAL PRODUCTION RECOVERY

MODE:
RECOVER → AUDIT → RESEARCH → RECONCILE
→ DESIGN → IMPLEMENT → RECORD
→ REVIEW → REFINE → VERIFY
→ CHECKPOINT → CONTINUE

PLANNING / RESEARCH: GEMINI NEON
ARCHITECTURE / INTEGRATION: GEMINI HELIUM
ATOMIC IMPLEMENTATION: FLASH-LITE 3.5
QA: INDEPENDENT REVIEW AGENTS

USE EXISTING:

SENIOR DEVELOPER SKILL
SENIOR DESIGN SKILL
MASTER ART DEPARTMENT SKILL
VIDEO REFERENCE CRAFT SKILL
ART LEDGER
UNIVERSE ART BIBLE
CMP WORKLIST
RECOVERY CHECKPOINTS

==================================================
CREATOR DIRECTIVE
==================================================

THE ENTIRE GAME REQUIRES ARTISTIC
AND TECHNICAL RECONSTRUCTION.

The title screen is only one symptom.

The same visual-quality problems affect:

HAPPI
SAHRA
BOSSES
MOBS
NPCS
PROJECTILES
ATTACKS
SPELLS
ITEMS
WEAPONS
ARMOUR
ENVIRONMENTS
ARCHITECTURE
LIGHTING
SHADOWS
ANIMATION
CINEMATICS
UI
HUD
INVENTORY
MENUS
ARENA BOUNDARIES
GAMEPLAY EFFECTS
ASCII RENDERING.

Our current engine has sophisticated
technical foundations but does not
consistently produce finished artwork.

The game still looks:

GEOMETRIC
RIGID
REPETITIVE
LOW DETAIL
GENERIC
DISCONNECTED
MECHANICALLY GENERATED
ARTIFICIAL
VISUALLY INCONSISTENT.

Some original creator artwork became
worse after the engine overhaul.

This is unacceptable.

We must repair the entire production
pipeline, not merely polish individual
screens or add more shader effects.

==================================================
1. ESTABLISH THREE SENIOR DEPARTMENTS
==================================================

ENGINEERING:

Principal Engine Architect
WebGL/Three.js Engineer
Physics Engineer
Collision Engineer
Animation Systems Engineer
Rendering Engineer
Performance Engineer
Asset Pipeline Engineer
Tools Engineer
QA Engineer

ART:

Creative Director
Fine Art Researcher
Concept Artist
Character Artist
Creature Artist
Environment Artist
Material Artist
Lighting Artist
Animator
Rigger
VFX Artist
ASCII Artist
UI Artist
Cinematic Art Director

DESIGN:

Game Director
Combat Designer
Boss Designer
Encounter Designer
Level Designer
Systems Designer
Narrative Designer
UI/UX Designer
Gameplay Readability Specialist

Use actual available agents.

These are functional responsibilities.

One architectural integration owner.

==================================================
2. FULL GAME INVENTORY
==================================================

Audit EVERY player-visible feature.

Create a complete inventory of:

TITLE SCREEN
CHARACTER CREATION
OPENING CINEMATIC
HUB
ALL BIOMES
ALL ARENAS
ALL BOSSES
ALL MOBS
ALL NPCS
ALL ATTACKS
ALL PROJECTILES
ALL SPELLS
ALL ITEMS
ALL WEAPONS
ALL ARMOUR
ALL SKILL EFFECTS
ALL UI PANELS
ALL MENUS
ALL CINEMATICS
ALL STORY TRANSITIONS
ALL ENVIRONMENTAL EFFECTS.

Do not use representative examples
as a substitute for full coverage.

Representative examples establish
the repair method before rollout.

==================================================
3. RECOVER ORIGINAL CREATOR ART
==================================================

Recover:

LAST PRE-OVERHAUL SANDBOX
ORIGINAL BOSS SPRITES
ORIGINAL ATTACK DESIGNS
ORIGINAL PROJECTILES
ORIGINAL ANIMATIONS
APPROVED ARTWORK
CANONICAL KRECIPE FILES
HISTORICAL KPACK FILES
CREATOR DECISIONS
ART LEDGER REFERENCES.

Preserve all original files and hashes.

Historical Excel is secondary where
later creator-edited Sandbox work exists.

Do not assume current production
represents approved creative intent.

==================================================
4. FORENSIC VISUAL REGRESSION AUDIT
==================================================

For every major asset compare:

ORIGINAL CREATOR VERSION
PRE-OVERHAUL VERSION
CURRENT SOURCE ASSET
CURRENT KPACK
CURRENT WEBGL OUTPUT
CURRENT PRODUCTION GAMEPLAY.

Identify where visual quality degraded.

Classify causes:

BAD GEOMETRY
MISSING SURFACE DETAIL
WRONG MATERIAL
POOR RIGGING
BAD SKINNING
BROKEN ANIMATION
WRONG SCALE
INCORRECT PROJECTION
GLYPH REPETITION
BAKING LOSS
TEXTURE FILTERING
RENDER COMPOSITING
GENERIC FALLBACK
MISSING ASSET.

Provide source-grounded evidence.

==================================================
5. PROFESSIONAL ART RESEARCH
==================================================

Use the existing Master Art Department Skill.

Research the creator's preferred artists:

BASQUIAT
KEITH HARING
NORMAN LEWIS
HEDDA STERNE
LEE KRASNER
JOAN MITCHELL
RAUSCHENBERG
JASPER JOHNS
DAPHNE ODJIG
ALEX JANVIER
INDIGENOUS GROUP OF SEVEN.

Also research:

GLOBAL ART HISTORY
ARCHITECTURE
SCULPTURE
FASHION
TEXTILES
WEAPONS
ARMOUR
METALLURGY
JEWELLERY
SCIENCE FICTION
WUXIA
XIANXIA
LIGHT NOVELS
ANIME.

Study actual methods and artworks.

Extract transferable principles.

Do not copy recognizable artworks.

==================================================
6. PROFESSIONAL GAME RESEARCH
==================================================

Study:

DIABLO II RESURRECTED / ROTW
PATH OF EXILE
PATH OF EXILE 2
DOTA 2 / SOURCE 2
WORLD OF WARCRAFT
WARCRAFT III
STARCRAFT II
SECRET OF MANA
CHRONO TRIGGER
FINAL FANTASY PIXEL REMASTERS
GAME BOY ADVANCE RPGS
STARDEW VALLEY
SPORE.

Research how professional games achieve:

ARTISTIC COHERENCE
DETAILED ASSETS
READABLE CHARACTERS
BELIEVABLE ANIMATION
PROJECTILE IDENTITY
ENVIRONMENTAL IMMERSION
LIGHTING
SHADOWS
MATERIALS
UI
CINEMATICS
GAMEPLAY READABILITY.

Use documented methods and
actual creator-provided references.

==================================================
7. EXISTING GITHUB VIDEO RESEARCH
==================================================

Resume the existing Art Ledger.

Analyze creator-uploaded videos.

Use approximately 60-second windows.

Inspect consecutive frames for
important sequences.

Record actual timestamps.

Preserve completed checkpoints.

Do not reanalyze verified footage.

Do not build another Video Lab UI.

==================================================
8. FULL CHARACTER ART RECONSTRUCTION
==================================================

Audit:

HAPPI
SAHRA
ALL BOSSES
ALL MOBS
ALL NPCS
SUMMONS
AVATAR FORMS.

Require:

BELIEVABLE ANATOMY
PROPORTIONS
COMPLETE GEOMETRY
SKINNING
RIGGING
MATERIALS
CLOTHING
ARMOUR
WEAPONS
SURFACE DETAIL
SILHOUETTE
COLOUR
ANIMATION
SECONDARY MOTION.

No low-detail placeholder bodies.

No disconnected parts.

No generic primitive construction.

==================================================
9. ANIMATION RECOVERY
==================================================

Fix:

SKATING
FOOT SLIDING
RIGID IDLES
MISSING BREATHING
WEIGHTLESS MOVEMENT
BAD TURNING
BAD ATTACK FOLLOW-THROUGH
MISSING HIT REACTIONS
BROKEN BLENDING.

Investigate:

ROOT MOTION
IK
FOOT LOCKING
WEIGHT TRANSFER
ACCELERATION
DECELERATION
ANIMATION EVENTS
JOINT DEFORMATION.

Verify actual gameplay movement.

==================================================
10. SECONDARY MOTION
==================================================

Improve:

CAPES
CLOTHING
HAIR
FUR
FEATHERS
TAILS
WINGS
CHAINS
ACCESSORIES.

Study physical material behavior.

Use:

MULTI-POINT DEFORMATION
SPRING CHAINS
INERTIA
DAMPING
CONSTRAINTS
BODY COLLISION
DELAYED MOTION
MATERIAL STIFFNESS.

Extend existing systems.

Do not create another animation engine.

==================================================
11. BOSS ART & ATTACK RECOVERY
==================================================

Audit every canonical boss attack.

For each verify:

ORIGINAL CONCEPT
BOSS PERSONALITY
BODY ANIMATION
WEAPON MOVEMENT
PROJECTILE
TELEGRAPH
TRAJECTORY
COLLISION
DAMAGE
IMPACT
RECOVERY
ARTISTIC QUALITY.

Prioritize:

LINA A01 FIRE SLASH
ISOKA BUNGEE GUM
RONIN A01
FROST BLIZZARD
FROST ICE CAGE
BRINEBEARD HOOK
METEOR
NOVA.

Preserve original attack identities.

Lina A01 must remain a flaming
sword-wave released by her sword.

No generic replacements.

==================================================
12. PROJECTILE & SPELL RECONSTRUCTION
==================================================

Every projectile must communicate
its actual material and mechanic.

FIRE:
Combustion and turbulent flame.

ICE:
Crystalline construction and fracture.

LIGHTNING:
Branching electrical movement.

METEOR:
Visible descent and heavy impact.

HOOK:
Physical attachment and pull.

TETHER:
Stretch, tension and recoil.

SWORD WAVE:
Directional cutting silhouette.

Do not use recoloured generic orbs.

==================================================
13. UNIVERSAL SCALE RECONCILIATION
==================================================

Audit scale across:

PLAYER
BOSSES
MOBS
PROJECTILES
WEAPONS
ITEMS
ENVIRONMENTS
BACKGROUNDS
TELEGRAPHS
SHADOWS
VFX.

Use canonical world units.

Preserve 38-degree projection.

Verify GLB → KPACK → WebGL parity.

Fix shared scale contracts first.

Do not manually resize hundreds of
assets to hide systemic defects.

==================================================
14. PHYSICS & VISUAL SYNCHRONIZATION
==================================================

Unify:

ANIMATION
SOURCE SOCKET
TARGET SNAPSHOT
TARGET LOCK
PROJECTILE RELEASE
TRAJECTORY
TRAIL
TELEGRAPH
HITBOX
DAMAGE
IMPACT
RECOVERY.

Use existing authoritative attack records.

No independent visual trajectories.

No unexplained damage outside warnings.

==================================================
15. EXPANDED ASCII ART
==================================================

Preserve at least:

1,152,000 ASCII CELLS PER FRAME.

The current limited glyph vocabulary
is insufficient as a final art standard.

Evaluate:

32
64
128
256 GLYPH CANDIDATES.

Implement material-aware glyph selection
where validated.

Use:

DIRECTIONAL HATCHING
GESTURAL MARK-MAKING
ORGANIC CONTOURS
STIPPLING
LAYERED SHADING
COLOUR INTERACTION
MATERIAL-SPECIFIC GLYPHS.

Do not add random glyph noise.

Preserve authored KPACK sprites.

==================================================
16. COMPLETE ENVIRONMENT RECONSTRUCTION
==================================================

Audit:

CITADEL
HUB
ALL FIVE BIOMES
BOSS ARENAS
SECRET LOCATIONS
BACKGROUND ENVIRONMENTS.

Research individual components:

COLUMNS
ARCHES
GATES
STAIRS
WINDOWS
SCULPTURES
STONEWORK
METALWORK
VEGETATION
FURNITURE
MACHINERY
LIGHT FIXTURES
ENVIRONMENTAL PROPS.

Design components individually.

Assemble using existing Creator Forge.

Do not generate whole environments
as flattened final concept images.

==================================================
17. LIVING WORLD ART DIRECTION
==================================================

KIZUNA begins in a beautiful,
colourful, cheerful living world.

Darkness emerges gradually
through the canonical story.

Preserve:

SAHRA MISSING
→ HAPPI SEARCHES
→ FALL
→ CITADEL ARRIVAL.

Use:

ORGANIC FORMS
RICH MATERIALS
EXPRESSIVE COLOUR
NATURAL MOVEMENT
ENVIRONMENTAL HISTORY
LORE-DRIVEN ARCHITECTURE.

No monotonous black/gold world.

==================================================
18. LIGHTING & SHADOWS
==================================================

Audit all lighting systems.

Every light must have a source.

Study:

SUNLIGHT
MOONLIGHT
FIRELIGHT
CRYSTALS
RUNES
PORTALS
PROJECTILES.

Unify:

LIGHTING
MATERIAL RESPONSE
SHADOWS
CONTACT SHADOWS
AMBIENT LIGHT
REFLECTIONS
ATMOSPHERIC EFFECTS.

Avoid duplicated or contradictory
lighting calculations.

==================================================
19. COMPLETE UI & UX REDESIGN
==================================================

Audit:

TITLE MENU
HERO CREATION
HUD
HEALTH/MANA
SKILLS
INVENTORY
EQUIPMENT
STASH
VENDOR
CRAFTING
ITEM TOOLTIPS
BESTIARY
MAP
SETTINGS
PAUSE
DEATH
VICTORY
NG+.

Current generic rectangular UI
is not acceptable as final artwork.

Research:

TYPOGRAPHY
PANEL CONSTRUCTION
ICONS
BUTTON STATES
MATERIALS
SPACING
HIERARCHY
ACCESSIBILITY
GAMEPLAY READABILITY.

Design original KIZUNA interfaces.

Do not merely add decorative borders.

==================================================
20. CINEMATIC RECONSTRUCTION
==================================================

Audit every cinematic.

Use:

ACTUAL CANONICAL CHARACTERS
CURRENT EQUIPMENT
BODY ANIMATION
CAMERA BLOCKING
LIGHTING
COLOUR SCRIPTING
AUDIO
EDITING
PACING
ENVIRONMENTAL CONTINUITY.

No static screenshot substitutes.

No repeated story triggers.

No generic story slides.

==================================================
21. ITEM & EQUIPMENT ART
==================================================

Audit all 233 items.

For each inspect:

LORE
CONSTRUCTION
MATERIALS
GEOMETRY
SURFACE DETAIL
INVENTORY ART
WORLD DROP ART
EQUIPPED APPEARANCE
ANIMATION
SPECIAL SPELL
VFX.

Use existing Item Forge.

Preserve canonical IDs and mechanics.

==================================================
22. SOUND & FEEDBACK
==================================================

Audit:

WEAPON SOUNDS
SPELL SOUNDS
IMPACTS
FOOTSTEPS
AMBIENCE
BOSS MOTIFS
CINEMATIC AUDIO
UI FEEDBACK.

Sound must reinforce visible action.

Material, weight, distance and
environment must be perceptible.

==================================================
23. FULL GAME ART COHERENCE
==================================================

Every screen must feel like KIZUNA.

Audit:

SHAPE LANGUAGE
COLOUR
MATERIALS
GLYPHS
LIGHTING
CHARACTER PROPORTIONS
ENVIRONMENT SCALE
ANIMATION
UI
VFX
CINEMATICS.

Different biomes may have distinct
artistic identities.

All must share one universe.

==================================================
24. ENGINE & RENDER PIPELINE
==================================================

Audit:

ANVIL2D
THREE.JS
WEBGL2
CANVAS2D
KPACK
GLB
ASCII RASTERIZER
MATERIAL SHADERS
ASSET STREAMING.

Identify duplicated rendering work.

Move gameplay compositing toward
one verified GPU pipeline.

Preserve offline Canvas2D tools
where useful.

Do not double-convert ASCII artwork.

==================================================
25. PERFORMANCE
==================================================

Preserve:

1,152,000 ASCII CELLS.
60HZ SIMULATION.
60 FPS TARGET.

Optimize for weak integrated GPUs.

Use:

GPU INSTANCING
TEXTURE ATLASES
CACHED MATERIALS
PREBAKED DETAIL
BOUNDED STREAMING
OBJECT POOLS
EFFICIENT SHADERS
CARTRIDGE-ERA REUSE PRINCIPLES.

Measure actual performance.

Do not sacrifice artistic detail
without creator authorization.

==================================================
26. FULL SOURCE CODE AUDIT
==================================================

Inspect:

ARCHITECTURE
MODULE OWNERSHIP
IMPORTS
LOOPS
STATE MUTATION
MEMORY
COMMENTS
HASHES
PROVENANCE
ERROR HANDLING
TESTS
LEGACY CODE
DUPLICATION
DOCUMENTATION.

Repair confirmed defects.

Keep code understandable,
maintainable and reusable.

Do not rewrite working systems
without measurable justification.

==================================================
27. ART LEDGER & RESEARCH AUTHORITY
==================================================

All research goes into the
existing permanent Art Ledger.

The Master Art Department Skill
defines artistic workflows.

The Art Ledger stores evidence.

The CMP DAG tracks implementation.

Do not create competing databases.

==================================================
28. FULL GAME VISUAL DEFECT MATRIX
==================================================

For every player-visible asset record:

ASSET_ID
SYSTEM
CANONICAL_SOURCE
ORIGINAL_ART
CURRENT_ART
CURRENT_DEFECT
ROOT_CAUSE
ARTISTIC_REFERENCE
ENGINEERING_REFERENCE
REQUIRED_REPAIR
DEPENDENCIES
TEST_SCENARIO
VIDEO_EVIDENCE
CREATOR_STATUS.

Classify:

WORKING
REGRESSED
PARTIAL
PLACEHOLDER
MISSING
DISCONNECTED
CREATOR_REVIEW.

==================================================
29. ROOT-CAUSE-FIRST REPAIR
==================================================

Prioritize shared causes:

BAD SOURCE GEOMETRY
BAD RIGGING
BAD SKINNING
WRONG SCALE
BROKEN PROJECTION
BAD ANIMATION TIMING
MISSING SECONDARY MOTION
REPETITIVE GLYPHS
GENERIC MATERIALS
DUPLICATE RENDER PATHS
BROKEN ASSET MAPPING
WRONG PROJECTILE TRAJECTORY.

Do not fix systemic defects through
hundreds of individual offsets.

==================================================
30. AUTONOMOUS IMPLEMENTATION
==================================================

After the complete audit and
shared architectural contract review:

Begin safe authorized repairs.

Use the existing CMP dependency DAG.

Dispatch independent READY tasks.

For each:

PRESERVE BASELINE
→ IMPLEMENT
→ TARGETED TEST
→ RENDER
→ RECORD GAMEPLAY
→ VIDEO ANALYZE
→ COMPARE REFERENCE
→ REFINE
→ PERFORMANCE TEST
→ CHECKPOINT.

Do not stop after one task.

Continue while safe READY work exists.

Major canonical redesigns require
creator approval before promotion.

==================================================
31. MANDATORY VISUAL COLD TEST
==================================================

Every meaningful visual change requires:

30–60 SECONDS OF ACTUAL
PRODUCTION GAMEPLAY.

Capture:

NORMAL PLAYER VIEW
DIAGNOSTIC VIEW
SIMULATION TRACE.

Inspect consecutive frames.

Compare:

ORIGINAL CREATOR VERSION
CURRENT PRODUCTION
IMPROVED VERSION.

Code PASS is not visual PASS.

Screenshot PASS is not animation PASS.

==================================================
32. ARTISTIC QUALITY GATES
==================================================

Every asset must pass:

CONCEPT
SILHOUETTE
ANATOMY/FORM
CONSTRUCTION
MATERIALS
COLOUR/VALUE
DETAIL
ANIMATION
LIGHTING
ASCII TRANSLATION
WORLD INTEGRATION
GAMEPLAY READABILITY
PERFORMANCE
CREATOR APPROVAL.

Do not mark an asset finished
because it renders successfully.

==================================================
33. MULTI-AGENT EXECUTION
==================================================

Use maximum safe available agents.

Parallelize independent:

ART RESEARCH
CHARACTER ART
BOSS ART
MOB ART
PROJECTILES
ANIMATION
ENVIRONMENTS
UI
CINEMATICS
ITEMS
ENGINEERING
PERFORMANCE
QA.

One writer/file.
One integration owner.

No duplicate research.

No conflicting canonical changes.

Wait for genuine dependencies.

Checkpoint every verified task.

==================================================
34. PREVENT AI EXECUTION CRASHES
==================================================

Use bounded tasks.

One GPU-heavy browser job at a time.

No simultaneous full test suite
and software-WebGL capture.

Use disk-first findings.

Save atomic checkpoints.

Resume from completed work.

Do not repeat verified research.

==================================================
35. FIRST VERTICAL SLICES
==================================================

Before full-game rollout, complete:

A. HAPPI
Breathing, locomotion, foot planting,
materials and secondary motion.

B. LINA A01
Original flaming sword slash,
animation, projectile and collision.

C. RONIN
Body/weapon animation and contact.

D. ISOKA
Bungee Gum, targeting and tether physics.

E. FROST
Blizzard and Ice Cage.

F. CITADEL
Modular architecture, material detail,
organic composition and living atmosphere.

G. UI
Complete gameplay HUD and inventory.

H. CINEMATIC
One complete directed story sequence.

I. ENGINE
One non-KIZUNA Forge-to-runtime export.

These establish the production standard.

==================================================
36. SCALE TO THE ENTIRE GAME
==================================================

After calibration passes:

Apply validated shared corrections
across the full inventory.

Audit every boss, mob, projectile,
item, environment, UI screen
and cinematic.

Do not declare full coverage from
a handful of successful examples.

Maintain per-asset verification status.

==================================================
37. FLASH-LITE TASK CONTRACT
==================================================

Every task requires:

TASK_ID
PRODUCT
ASSET_ID
CANONICAL_SOURCE
ART_LEDGER_REFERENCE
ROOT_CAUSE
EXACT_FILES
EXACT_FUNCTIONS
DEPENDENCIES
IMPLEMENTATION_STEPS
EXPECTED_VISUAL_RESULT
TEST_COMMAND
VIDEO_SCENARIO
PASS_CRITERIA
PERFORMANCE_CRITERIA
ROLLBACK
NEXT_ACTION.

No vague improvement assignments.

Helium owns integration.

==================================================
38. COMPLETION GATES
==================================================

Use:

CODE_PASS
RUNTIME_PASS
ART_PASS
ANIMATION_PASS
COMBAT_PARITY_PASS
VISUAL_PASS
PERFORMANCE_PASS
SANDBOX_PASS
CREATOR_REVIEW
CREATOR_APPROVED
RELEASE_APPROVED.

No generic PASS.

Do not claim Gold prematurely.

==================================================
39. REQUIRED DELIVERABLES
==================================================

Update existing canonical reports.

Produce:

KIZUNA_FULL_VISUAL_INVENTORY.md
KIZUNA_ORIGINAL_ART_RECOVERY.md
KIZUNA_VISUAL_REGRESSION_MATRIX.md
KIZUNA_CHARACTER_ANIMATION_AUDIT.md
KIZUNA_BOSS_ATTACK_ART_AUDIT.md
KIZUNA_PROJECTILE_FIDELITY_AUDIT.md
KIZUNA_ENVIRONMENT_ART_AUDIT.md
KIZUNA_UI_ART_AUDIT.md
KIZUNA_CINEMATIC_ART_AUDIT.md
ANVIL2D_RENDER_PIPELINE_AUDIT.md
KIZUNA_FULL_GAME_REPAIR_DAG.md
KIZUNA_VISUAL_QA_EVIDENCE.md

Reuse existing report locations.

No duplicate master plans.

==================================================
FINAL DIRECTIVE
==================================================

THE TITLE SCREEN IS ONLY A SYMPTOM.

THE ENTIRE GAME MUST BE RECONCILED.

RESTORE ORIGINAL CREATOR ART.

REPAIR SOURCE GEOMETRY.

MAKE CHARACTERS BREATHE AND MOVE.

MAKE CLOTHING AND EQUIPMENT REACT.

MAKE BOSSES VISUALLY DISTINCT.

MAKE PROJECTILES MATCH THEIR NAMES.

MAKE TELEGRAPHS MATCH ACTUAL DANGER.

MAKE ITEMS BEAUTIFUL AND MEANINGFUL.

MAKE ENVIRONMENTS RICH AND ALIVE.

MAKE UI ORIGINAL AND COHERENT.

MAKE CINEMATICS REAL.

MAKE SCALE CONSISTENT.

MAKE LIGHTING PHYSICALLY GROUNDED.

MAKE ASCII EXPRESS ARTISTIC DETAIL.

PRESERVE 1,152,000 ASCII CELLS.

PRESERVE 60HZ DETERMINISM.

TARGET 60 FPS ON WEAK HARDWARE.

DO NOT BUILD ANOTHER ENGINE.

DO NOT BUILD ANOTHER FORGE.

DO NOT CREATE GENERIC REPLACEMENTS.

AUDIT → RESEARCH → IMPLEMENT
→ RECORD → REVIEW → REFINE
→ VERIFY → CHECKPOINT → NEXT.

CONTINUE AUTONOMOUSLY THROUGH ALL
SAFE AUTHORIZED READY TASKS.

DELIVER A COMPLETE, COHERENT,
BEAUTIFUL KIZUNA AND A PROFESSIONAL,
REUSABLE ANVIL2D CREATOR ENGINE.

KIZUNA / ANVIL2D
P0 ANSENJEO VISUAL FIDELITY BENCHMARK
ACTUAL VIDEO EXAMINATION & GAME RECOVERY

CREATOR VERDICT:

KIZUNA'S CURRENT VISUAL QUALITY IS
FAR BELOW THE REFERENCE STANDARD.

I have provided extensive reference footage,
yet our game remains visually disappointing.

Ansenjeo's ASCII MMORPG, Unlit Night,
is a particularly important benchmark.

DO NOT JUST LOOK AT SCREENSHOTS.

ACTUALLY WATCH THE DEVELOPMENT VIDEOS.

EXAMINE THE MOTION, MATERIALS,
CHARACTERS, ENVIRONMENTS AND GLYPHS.

THEN AUDIT AND IMPROVE KIZUNA.

==================================================
1. RECOVER EXISTING RESEARCH
==================================================

Read:

Master Art Department Skill
Video Reference Craft Skill
Permanent Art Ledger
GitHub reference videos
Existing visual research
Existing checkpoints
Universe Art Bible
CMP worklist.

Do not repeat completed verified research.

Do not create another Video Lab.

==================================================
2. RESEARCH ANSENJEO
==================================================

Research the creator Ansenjeo
and the game Unlit Night.

Inspect official/public creator posts,
development diaries and gameplay footage.

Prioritize:

CHARACTER RENDERING
CREATURE DETAIL
MATERIAL TEXTURES
GLYPH SELECTION
WATER REFLECTIONS
SHADOWS
LIGHTING
VEGETATION
WEATHER
ENVIRONMENTAL DETAIL
DUNGEONS
COMBAT
ANIMATION
CAMERA MOVEMENT
VISUAL READABILITY.

Record exact source URLs and timestamps.

==================================================
3. ACTUALLY RECORD OR EXTRACT FOOTAGE
==================================================

Use authorized browser/VM access
and existing video-analysis tools.

Where permitted:

- open creator videos
- play the actual footage
- capture screen recordings
- extract representative frames
- inspect consecutive frames
- preserve source timestamps.

For short clips, inspect the complete clip.

For longer footage, use bounded
approximately 60-second windows.

Use 5–10-second focused sequences
for detailed animation analysis.

Do not bypass platform access controls.

If recording is unavailable, use
authorized local copies or uploaded files.

Do not fabricate viewing.

==================================================
4. STUDY GLYPH CRAFTSMANSHIP
==================================================

Determine how the footage communicates:

SILHOUETTE
FORM
VOLUME
MATERIAL
SURFACE DIRECTION
TEXTURE
DEPTH
LIGHTING
MOVEMENT.

Investigate:

GLYPH VOCABULARY
GLYPH ARRANGEMENT
DENSITY
COLOUR
DIRECTIONAL STROKES
CONTOUR FOLLOWING
MATERIAL PATTERNS
TEMPORAL STABILITY.

Do not infer the creator's exact
shader implementation from video.

Separate observed appearance
from proposed engineering methods.

==================================================
5. MATERIAL-BY-MATERIAL COMPARISON
==================================================

Study visible examples of:

STONE
METAL
ARMOUR
FABRIC
FUR
SCALES
VEGETATION
WOOD
WATER
FIRE
MAGICAL EFFECTS.

For each determine:

WHAT MAKES IT RECOGNIZABLE?

HOW IS FORM COMMUNICATED?

HOW IS TEXTURE ORGANIZED?

HOW DOES LIGHT AFFECT IT?

HOW DOES IT MOVE?

HOW DOES IT REMAIN READABLE
AT NORMAL GAMEPLAY SCALE?

Compare against KIZUNA.

==================================================
6. CHARACTER FIDELITY
==================================================

Inspect:

BODY SILHOUETTE
ARMOUR
EQUIPMENT
SURFACE DETAIL
ANIMATION
LOCOMOTION
FOOT PLANTING
IDLE MOTION
SECONDARY MOTION
SHADOWS
WORLD INTEGRATION.

Compare against:

HAPPI
LINA
RONIN
MOONHOWL
CRYSTAL WARDEN
OTHER CANONICAL BOSSES.

Identify why KIZUNA characters
appear rigid, undersized,
disconnected or low-detail.

==================================================
7. ENVIRONMENTAL FIDELITY
==================================================

Inspect:

GROUND MATERIALS
VEGETATION
ARCHITECTURE
WATER
REFLECTIONS
SHADOWS
WEATHER
OBJECT DENSITY
SURFACE VARIATION
ENVIRONMENTAL ANIMATION.

Determine how the reference world
achieves visual richness and continuity.

Compare against all five KIZUNA biomes,
the Citadel, hub and boss arenas.

==================================================
8. COMBAT READABILITY
==================================================

Inspect available combat footage.

Analyze:

ATTACK ANTICIPATION
WEAPON MOTION
PROJECTILE SILHOUETTES
TRAILS
IMPACTS
ENEMY REACTIONS
PLAYER MOVEMENT
DANGER COMMUNICATION
VISUAL CLUTTER.

Do not infer hidden hitboxes
from footage alone.

Use KIZUNA telemetry for exact
collision and telegraph verification.

==================================================
9. KIZUNA PRODUCTION CAPTURE
==================================================

Capture actual production gameplay.

For each matched scenario:

A. Normal player view, 30–60 seconds.
B. Diagnostic view.
C. Deterministic simulation trace.

Use comparable:

CAMERA DISTANCE
CHARACTER SCALE
ENVIRONMENT TYPE
MATERIAL
MOVEMENT
EFFECT CLASS.

Compare actual rendered results.

Do not use Forge previews as substitutes
for production gameplay.

==================================================
10. FRAME-ALIGNED COMPARISON
==================================================

For significant sequences compare:

REFERENCE
vs
KIZUNA CURRENT
vs
KIZUNA IMPROVED.

Inspect:

SILHOUETTE
MATERIAL
DETAIL
LIGHTING
SHADOW
ANIMATION
TEMPORAL STABILITY
READABILITY
WORLD COHERENCE.

Record precise timestamps.

Use synchronized traces where available.

==================================================
11. FULL SOURCE-ART AUDIT
==================================================

Determine whether KIZUNA defects
originate in:

SOURCE GEOMETRY
RIGGING
SKINNING
MATERIALS
TEXTURES
ANIMATION
ASCII BAKING
GLYPH SELECTION
SCALE
PROJECTION
RENDER COMPOSITING
LIGHTING
SHADOWS.

Do not assume the shader alone
causes poor artistic quality.

==================================================
12. EXPANDED GLYPH RESEARCH
==================================================

Preserve at least:

1,152,000 ASCII CELLS PER FRAME.

Audit the existing 14-glyph system.

Evaluate:

32
64
128
256 GLYPH CANDIDATES.

Research material-specific glyph banks.

Investigate:

DIRECTIONAL HATCHING
CONTOUR-FOLLOWING STROKES
CONTROLLED REPETITION
MATERIAL TEXTURES
SURFACE-ALIGNED PATTERNS
TEMPORAL STABILITY.

Do not add random glyph noise.

==================================================
13. UNIFY SHADOWS AND LIGHTING
==================================================

Study reference footage for:

CHARACTER CONTACT SHADOWS
ENVIRONMENTAL SHADOWS
WATER REFLECTIONS
LIGHT SOURCE BEHAVIOUR
WEATHER LIGHTING
MATERIAL RESPONSE.

Audit existing KIZUNA lighting systems.

Preserve physically coherent
38-degree world projection.

Use efficient GPU methods.

==================================================
14. PRESERVE KIZUNA'S IDENTITY
==================================================

Ansenjeo is a quality benchmark,
not an art style to copy.

KIZUNA must remain:

EXPRESSIVE PAINTERLY ASCII
COLOURFUL LIVING FANTASY
ORGANIC ARTISTIC FORMS
MEDIEVAL CRAFTSMANSHIP
MYSTICAL SCI-FI
PROGRESSIVE DARKNESS.

Preserve original boss identities
and creator-authored attacks.

==================================================
15. FULL-GAME APPLICATION
==================================================

Do not limit this work to the title screen.

Audit and improve:

HAPPI
SAHRA
BOSSES
MOBS
PROJECTILES
SPELLS
ITEMS
ENVIRONMENTS
VEGETATION
WATER
LIGHTING
SHADOWS
UI
CINEMATICS
ANIMATION
ASCII MATERIALS.

Use the full-game visual inventory.

==================================================
16. ROOT-CAUSE REPAIR
==================================================

For each confirmed defect record:

DEFECT_ID
REFERENCE_SOURCE
REFERENCE_TIMESTAMP
KIZUNA_TIMESTAMP
OBSERVED_DIFFERENCE
ROOT_CAUSE
EXACT_FILES
EXACT_FUNCTIONS
REQUIRED_CHANGE
EXPECTED_VISUAL_RESULT
TEST
ROLLBACK.

Prefer shared engine repairs
over per-asset workarounds.

==================================================
17. AUTONOMOUS IMPLEMENTATION
==================================================

After the source-grounded audit:

Helium owns architecture.

Flash-Lite executes atomic tasks.

Use the existing CMP DAG.

Implement safe approved changes.

For each:

IMPLEMENT
→ TARGETED TEST
→ RENDER
→ RECORD
→ VIDEO ANALYZE
→ COMPARE
→ REFINE
→ PROFILE
→ CHECKPOINT.

Continue while safe READY work exists.

Major canonical redesigns require
creator approval before promotion.

==================================================
18. PREVENT AI EXECUTION CRASHES
==================================================

Use bounded video-analysis tasks.

One video worker on constrained 
What I'd specifically make Neon study first
Ansenjeo reference	Research objective	KIZUNA problem
Creature glyph selection	How symbol arrangements communicate scales, volume and recognizable surfaces	Bosses and mobs look skeletal or low-detail
Material rendering	How armour and other materials remain visually distinct	Repetitive ASCII and generic surfaces
Water reflections	How motion, reflected light and surface distortion work together	Flat or disconnected environmental effects
Character shadows	How characters appear grounded in the world	Floating or skating characters
Grass physics	How small environmental movement makes a world feel alive	Static, artificial environments
Dungeon footage	How terrain, characters, materials and effects share one visual language	KIZUNA's disconnected rendering layers
The most important acceptance test

I would require Neon to produce a side-by-side motion comparison at actual gameplay scale, not merely compare screenshots.

The first comparison should show:

A character standing and moving.
Armour or another complex material.
A detailed environmental surface.
A light source and its shadows.
Environmental movement.
A recognizable combat effect, if comparable footage exists.

Then it must explain precisely what visual information Ansenjeo communicates that KIZUNA currently loses.

That distinction matters more than the raw glyph count.

My recommendation

Make Ansenjeo a permanent high-priority ASCII visual-fidelity benchmark in the Master Art Department Skill and existing Art Ledger.

But don't instruct Helium to imitate its exact appearance.

Use the footage to understand the principles behind convincing ASCII materials, form, lighting, and movement, then apply those principles through KIZUNA's own art direction and existing Anvil2D pipeline.

The next milestone should be an actual recorded KIZUNA scene that demonstrates comparable clarity and craftsmanship, not another report claiming the renderer has improved.
KIZUNA / ANVIL2D
P0 AUTONOMOUS BACKLOG COMPLETION
& FULL GAME VISUAL FIDELITY RECOVERY

MODE:
RECOVER → RECONCILE → AUDIT → RESEARCH
→ IMPLEMENT → RECORD → ANALYZE
→ REPAIR → VERIFY → CHECKPOINT → CONTINUE

EXECUTION LEAD: GEMINI HELIUM
RESEARCH LEAD: GEMINI NEON
ATOMIC IMPLEMENTATION: FLASH-LITE 3.5
QA: INDEPENDENT REVIEW AGENTS

USE EXISTING:

SENIOR DEVELOPER SKILL
SENIOR DESIGN SKILL
MASTER ART DEPARTMENT SKILL
VIDEO REFERENCE CRAFT SKILL
ART LEDGER
ENGINEERING RESEARCH
UNIVERSE ART BIBLE
CMP WORKLIST
RECOVERY CHECKPOINTS

==================================================
CREATOR DIRECTIVE
==================================================

STOP ACCUMULATING UNIMPLEMENTED PLANS.

We have already completed extensive research
and recorded many necessary improvements.

Much of that work remains unimplemented.

RECOVER EVERY UNFINISHED REQUIREMENT.

IMPLEMENT ALL SAFE, AUTHORIZED,
DEPENDENCY-READY WORK.

The entire game must also undergo
professional visual reconstruction.

Our current visual quality is far below
the references I supplied.

The game still suffers from:

- primitive source geometry
- skeletal-looking characters
- poor character animation
- foot sliding and skating
- missing breathing
- rigid clothing and capes
- inadequate surface detail
- repetitive ASCII glyphs
- generic materials
- incorrect scale
- disconnected sprites
- generic projectiles
- poor attack silhouettes
- projectile/telegraph disagreement
- inconsistent lighting and shadows
- repetitive architecture
- artificial-looking environments
- generic UI
- ugly arena boundaries
- unfinished cinematics
- inconsistent artistic direction.

The title screen is only one symptom.

THIS IS A FULL-GAME RECOVERY.

DO NOT BUILD ANOTHER ENGINE.

DO NOT CREATE ANOTHER FORGE.

DO NOT CREATE ANOTHER ART LEDGER.

DO NOT REPLACE CANONICAL ATTACKS
WITH GENERIC TEMPLATES.

==================================================
1. RECOVER ALL UNFINISHED WORK
==================================================

Search existing:

ART LEDGER
MASTER ART DEPARTMENT SKILL
ENGINEERING SKILLS
CMP WORKLIST
REQUIREMENTS LEDGER
RECOVERY CHECKPOINTS
GITHUB ISSUES
TODO/FIXME COMMENTS
AUDIT REPORTS
VISUAL QA REPORTS
TEST FAILURES
RELEASE GATES
CREATOR FEEDBACK
PREVIOUS IMPLEMENTATION PLANS.

Build one consolidated backlog.

Do not create a competing master plan.

==================================================
2. RECONCILE TASK STATUS AGAINST CODE
==================================================

For every recorded requirement determine:

IMPLEMENTED_AND_VERIFIED
IMPLEMENTED_NOT_VERIFIED
PARTIALLY_IMPLEMENTED
REGRESSED
NOT_IMPLEMENTED
BLOCKED
OBSOLETE
SUPERSEDED
CREATOR_DECISION.

Do not trust historical PASS labels.

Inspect actual source and runtime behavior.

A feature is not complete merely because
a function or module exists.

==================================================
3. ELIMINATE REDUNDANT WORK
==================================================

Deduplicate tasks by:

ROOT_CAUSE
SYSTEM
ASSET_ID
FUNCTION
REQUIRED_BEHAVIOR
DEPENDENCIES.

Merge equivalent tasks.

Preserve all original evidence links.

Do not repeat verified research.

Do not repeat completed video segments.

Do not rewrite already-correct systems.

==================================================
4. BUILD THE EXECUTION DAG
==================================================

Create a dependency-aware task graph.

Prioritize:

P0 GAME-BREAKING
P0 VISUAL REGRESSIONS
P0 SHARED ENGINE DEFECTS
P1 ARTISTIC FIDELITY
P1 ANIMATION
P1 UI/CINEMATICS
P1 PERFORMANCE
P2 POLISH.

Identify shared-file ownership.

Dispatch independent READY tasks.

Wait for genuine dependencies.

Do not wait when safe work is available.

==================================================
5. AUDIT THE COMPLETE GAME
==================================================

Inspect every player-visible system:

TITLE
HERO CREATION
HAPPI
SAHRA
ALL BOSSES
ALL MOBS
ALL NPCS
ALL PROJECTILES
ALL ATTACKS
ALL SPELLS
ALL ITEMS
ALL ENVIRONMENTS
ALL BIOMES
ALL ARENAS
ALL UI
ALL CINEMATICS
ALL LIGHTING
ALL SHADOWS
ALL AUDIO/VFX.

Maintain complete asset coverage.

Do not infer full-game quality
from a few screenshots.

==================================================
6. EXAMINE ALL REFERENCE VIDEOS
==================================================

Recover all creator-uploaded footage.

Use existing video-analysis software.

Prioritize:

PATH OF EXILE 2
STARCRAFT II
DOTA 2
DIABLO II RESURRECTED / ROTW
WORLD OF WARCRAFT
ANSENJEO / UNLIT NIGHT.

Also inspect other existing
creator-provided reference games.

Process approximately 60-second windows.

For important actions, inspect
consecutive frames.

Record actual timestamps.

Do not rely on thumbnails,
descriptions or AI-generated summaries.

==================================================
7. STUDY WHY THE REFERENCES LOOK GOOD
==================================================

For every relevant sequence analyze:

SILHOUETTE
FORM
ANATOMY
PROPORTIONS
MATERIALS
TEXTURES
LIGHTING
SHADOWS
COLOUR
COMPOSITION
DETAIL DENSITY
ANIMATION
SECONDARY MOTION
PROJECTILE IDENTITY
IMPACT
ENVIRONMENTAL DETAIL
VISUAL HIERARCHY
GAMEPLAY READABILITY.

Explain precisely what visual
information the reference communicates.

Do not write generic praise.

==================================================
8. PATH OF EXILE 2 BENCHMARK
==================================================

Study:

CHARACTER CONSTRUCTION
ANIMATION WEIGHT
WEAPON MOTION
SPELL FORMATION
PROJECTILE MATERIALS
PARTICLE DENSITY
IMPACT EFFECTS
ENVIRONMENTAL MATERIALS
LIGHTING
BOSS ATTACK READABILITY.

Identify transferable principles.

Do not copy proprietary assets.

==================================================
9. STARCRAFT II BENCHMARK
==================================================

Study:

TOP-DOWN READABILITY
UNIT SILHOUETTES
UNIT SCALE
ANIMATION CLARITY
ATTACK RELEASE
PROJECTILE TRAVEL
IMPACT
SHADOWS
ENVIRONMENTAL DETAIL
FACTION VISUAL IDENTITY
UI HIERARCHY.

Focus on how detail remains readable
at normal gameplay camera distance.

==================================================
10. DOTA 2 / SOURCE 2 BENCHMARK
==================================================

Study:

CHARACTER SILHOUETTES
MATERIAL RESPONSE
WEAPON ANIMATION
ROOT MOTION
FOOT PLANTING
CLOTH
SECONDARY MOTION
ABILITY EFFECTS
PROJECTILE IDENTITY
TARGETING CUES
GROUND EFFECTS
LIGHTING
SHADOWS
UI
COMBAT READABILITY.

Distinguish observed results
from documented engine methods.

==================================================
11. DIABLO II / ROTW BENCHMARK
==================================================

Study:

SPRITE/MODEL DETAIL
CHARACTER SCALE
WEAPON MOVEMENT
SPELL FORMATION
FIRE
ICE
LIGHTNING
METEORS
NOVA EFFECTS
SUMMONS
ENVIRONMENTAL DENSITY
ITEM PRESENTATION
IMPACT FEEDBACK
COMBAT CLARITY.

Use version-specific evidence.

Do not invent undocumented mechanics.

==================================================
12. ANSENJEO BENCHMARK
==================================================

Study actual footage of Unlit Night.

Focus on:

ASCII MATERIALS
GLYPH ARRANGEMENT
SURFACE VOLUME
CREATURE DETAIL
ARMOUR
WATER
REFLECTIONS
SHADOWS
VEGETATION
WEATHER
ENVIRONMENTAL MOTION.

Determine why recognizable forms
emerge from text-based rendering.

Do not imitate its exact artwork.

==================================================
13. ACTUAL KIZUNA COMPARISON
==================================================

Capture 30–60 seconds of
real production gameplay.

For each representative scenario:

REFERENCE FOOTAGE
vs
CURRENT KIZUNA
vs
IMPROVED KIZUNA.

Compare at normal playback speed.

Then inspect important frames.

Use comparable camera scale,
movement and attack categories.

Do not compare only still screenshots.

==================================================
14. FULL SOURCE ART RECONSTRUCTION
==================================================

Audit the actual source assets.

Determine whether defects originate in:

GEOMETRY
ANATOMY
RIGGING
SKINNING
MATERIALS
TEXTURES
ANIMATION
SECONDARY MOTION
ASCII BAKING
GLYPH SELECTION
SCALE
PROJECTION
LIGHTING
COMPOSITING.

Fix the earliest confirmed cause.

Do not polish defective source art
using additional shader effects.

==================================================
15. CHARACTER ANIMATION
==================================================

Repair:

FOOT SLIDING
SKATING
MISSING BREATHING
RIGID IDLES
BAD WALK/RUN CYCLES
BAD TURNING
WEIGHTLESS ATTACKS
MISSING FOLLOW-THROUGH
BAD HIT REACTIONS.

Verify:

ROOT VELOCITY
STANCE FOOT LOCKING
IK
ANIMATION SPEED
BLENDING
WEIGHT TRANSFER
RELEASE EVENTS.

==================================================
16. SECONDARY MOTION
==================================================

Repair:

CAPES
FABRIC
HAIR
FUR
FEATHERS
TAILS
WINGS
CHAINS
ACCESSORIES.

Use material-appropriate motion.

No rigid capes.

No identical spring behavior
for unrelated materials.

Preserve deterministic gameplay.

==================================================
17. BOSS ATTACK RESTORATION
==================================================

Recover original creator-authored attacks.

Prioritize:

LINA A01 FIRE SLASH
ISOKA BUNGEE GUM
RONIN A01
FROST BLIZZARD
FROST ICE CAGE
BRINEBEARD HOOK
METEOR
NOVA.

Preserve original mechanics.

Improve:

ANIMATION
FORMATION
PROJECTILE
TRAIL
TELEGRAPH
IMPACT
RECOVERY
ARTISTIC DETAIL.

No generic replacements.

==================================================
18. PROJECTILE & TELEGRAPH PARITY
==================================================

Use one authoritative attack timeline.

Synchronize:

SOURCE SOCKET
TARGET SNAPSHOT
TARGET LOCK
RELEASE TICK
TRAJECTORY
VISIBLE PROJECTILE
TRAIL
TELEGRAPH
COLLISION
DAMAGE
IMPACT.

Fix shared spatial and timing defects.

Do not add arbitrary visual offsets.

==================================================
19. SCALE & PROJECTION
==================================================

Audit:

PLAYER SCALE
BOSS SCALE
MOB SCALE
PROJECTILE SCALE
WEAPON SCALE
ENVIRONMENT SCALE
BACKGROUND SCALE
TELEGRAPH SCALE
SHADOW SCALE.

Preserve canonical 38-degree projection.

Verify GLB/KPACK/WebGL parity.

Use one world-unit contract.

==================================================
20. ASCII ART RECONSTRUCTION
==================================================

Preserve at least:

1,152,000 ASCII CELLS PER FRAME.

Expand the limited glyph vocabulary.

Evaluate 32/64/128/256 glyph candidates.

Implement material-aware selection
where validated.

Improve:

CONTOURS
FORM
VOLUME
MATERIAL IDENTITY
DIRECTIONAL STROKES
COLOUR
DEPTH
TEMPORAL STABILITY.

Avoid repetitive universal textures.

Preserve original authored KPACK art.

==================================================
21. ENVIRONMENTAL RECONSTRUCTION
==================================================

Audit every biome and location.

Use modular asset craftsmanship.

Research and build individual:

COLUMNS
ARCHES
GATES
STAIRS
SCULPTURES
STONEWORK
METALWORK
VEGETATION
WATER
MACHINERY
PROPS
LIGHT FIXTURES.

Make environments colourful,
organic, detailed and alive.

Darkness emerges gradually
through canonical story progression.

==================================================
22. UI & BOUNDARY REDESIGN
==================================================

Audit:

TITLE UI
HUD
INVENTORY
EQUIPMENT
STASH
VENDOR
CRAFTING
SKILLS
TOOLTIPS
BESTIARY
MAP
SETTINGS
DEATH/VICTORY.

Replace generic-looking presentation
with original KIZUNA design.

Research professional UI hierarchy
and historical game interfaces.

Preserve accessibility.

Arena boundaries must communicate
actual physical and collision limits.

==================================================
23. CINEMATIC RECONSTRUCTION
==================================================

Audit every cinematic.

Preserve canonical story:

SAHRA MISSING
→ HAPPI SEARCHES
→ FALL
→ CITADEL ARRIVAL.

Use actual canonical characters,
current equipment and real animation.

Improve:

CAMERA
ACTING
LIGHTING
COLOUR
PACING
EDITING
AUDIO
ENVIRONMENTAL CONTINUITY.

No static story-slide substitutes.

==================================================
24. COMPLETE ITEM & SPELL ART
==================================================

Audit all 233 items.

Audit player skills, Drop Skills,
36 combinations and Special Spells.

For each verify:

LORE
CONSTRUCTION
MATERIALS
GEOMETRY
ARTWORK
ANIMATION
VFX
SCALE
GAMEPLAY FUNCTION
WORLD INTEGRATION.

Use existing Item Forge and Art Ledger.

==================================================
25. UNIFY THE RENDERING PIPELINE
==================================================

Audit:

THREE.JS
WEBGL2
CANVAS2D
KPACK
GLB
ASCII SHADERS
LIGHTING
SHADOWS
PARTICLES
COMPOSITING.

Reduce unnecessary duplication.

Move normal gameplay rendering toward
one verified GPU pipeline.

Preserve useful offline Canvas2D tools.

Do not double-convert authored ASCII.

==================================================
26. PERFORMANCE & ENGINE QUALITY
==================================================

Preserve:

60HZ DETERMINISTIC SIMULATION.
1,152,000 ASCII CELLS.
60 FPS TARGET.

Optimize for weak integrated GPUs.

Audit:

HOT LOOPS
ALLOCATIONS
DRAW CALLS
GPU UPLOADS
SHADER COST
MEMORY
CACHES
ASSET STREAMING
LEGACY CODE
DUPLICATION
COMMENTS
HASHES
DOCUMENTATION
TEST COVERAGE.

Do not reduce visual fidelity
to conceal inefficient architecture.

==================================================
27. RESEARCH-TO-IMPLEMENTATION CONTRACT
==================================================

Every actionable finding must map to:

ART_LEDGER_RECORD
DEFECT_ID
ROOT_CAUSE
ASSET_ID
EXACT_FILES
EXACT_FUNCTIONS
REQUIRED_CHANGE
EXPECTED_VISUAL_RESULT
TEST_COMMAND
VIDEO_SCENARIO
PASS_CRITERIA
ROLLBACK
DEPENDENCIES.

No vague improvement tasks.

==================================================
28. AUTONOMOUS EXECUTION
==================================================

After the source-grounded audit:

Execute all safe authorized READY tasks.

Use the existing CMP dependency DAG.

Do not repeatedly return to planning.

For each task:

PRESERVE BASELINE
→ IMPLEMENT
→ TARGETED TEST
→ RECORD GAMEPLAY
→ ANALYZE VIDEO
→ COMPARE REFERENCE
→ REFINE
→ PROFILE
→ CHECKPOINT.

Dispatch newly READY tasks immediately.

Major canonical changes require
creator approval before promotion.

==================================================
29. ITERATIVE VISUAL REFINEMENT
==================================================

If visual QA fails:

1. Preserve failed evidence.
2. Identify exact visual defect.
3. Trace source/engine cause.
4. Implement a bounded correction.
5. Record new gameplay.
6. Compare again.
7. Verify no regressions.
8. Checkpoint.

Do not loop indefinitely.

After repeated unsuccessful attempts,
escalate the unresolved design decision.

Do not claim success without evidence.

==================================================
30. INDEPENDENT VISUAL QA
==================================================

The implementing agent must not
self-certify final visual quality.

Independent reviewers inspect:

NORMAL GAMEPLAY FIRST
DIAGNOSTIC VIEW SECOND
CODE/TELEMETRY THIRD.

Evaluate:

ARTISTIC QUALITY
ANIMATION
MATERIALS
LIGHTING
SCALE
PROJECTILES
TELEGRAPHS
READABILITY
WORLD COHERENCE.

Creator approval remains separate.

==================================================
31. MAXIMUM SAFE ASYNC AGENTS
==================================================

Use actual available agent capacity.

Parallelize independent:

RESEARCH
ART
ANIMATION
PROJECTILES
ENVIRONMENTS
UI
CINEMATICS
ENGINEERING
TESTS
DOCUMENTATION.

One writer/file.
One integration owner.

No duplicate research.

No competing shared contracts.

Wait for genuine dependencies.

Dispatch READY tasks immediately.

==================================================
32. PREVENT AGENT TIMEOUTS
==================================================

Use bounded tasks.

One GPU-heavy browser job at a time.

Do not run full test suites
alongside SwiftShader capture.

Use disk-first findings.

Checkpoint completed work.

Resume instead of restarting.

Do not repeat completed video windows.

==================================================
33. FULL-GAME COVERAGE
==================================================

Maintain per-asset status for:

ALL BOSSES
ALL ATTACKS
ALL MOBS
ALL PROJECTILES
ALL ITEMS
ALL SPELLS
ALL BIOMES
ALL UI SCREENS
ALL CINEMATICS.

Do not claim full-game completion
from representative vertical slices.

==================================================
34. QUALITY GATES
==================================================

Use:

CODE_PASS
RUNTIME_PASS
ART_PASS
ANIMATION_PASS
MATERIAL_PASS
SCALE_PASS
COMBAT_PARITY_PASS
VISUAL_PASS
PERFORMANCE_PASS
CREATOR_REVIEW
CREATOR_APPROVED
RELEASE_APPROVED.

No generic PASS.

No artistic approval from code tests.

==================================================
35. REQUIRED DELIVERABLES
==================================================

Update existing:

ART LEDGER
MASTER ART DEPARTMENT SKILL
ENGINEERING SKILLS
CMP WORKLIST
RECOVERY CHECKPOINTS.

Produce or update:

UNIMPLEMENTED_BACKLOG_AUDIT.md
FULL_GAME_VISUAL_GAP_MATRIX.md
REFERENCE_VIDEO_COMPARISON.md
SOURCE_ART_REGRESSION_AUDIT.md
ANVIL2D_SHARED_ROOT_CAUSES.md
AUTONOMOUS_REPAIR_DAG.md
VISUAL_QA_EVIDENCE.md
DUAL_PRODUCT_RELEASE_READINESS.md

Reuse canonical paths.

Do not create competing master plans.

==================================================
36. FIRST EXECUTION BATCH
==================================================

Begin with shared root causes.

Then complete:

A. HAPPI:
Breathing, locomotion, cloth motion.

B. LINA A01:
Original flaming sword slash.

C. RONIN:
Body/weapon animation and contact.

D. ISOKA:
Bungee Gum physics and visual continuity.

E. FROST:
Blizzard and Ice Cage.

F. CITADEL:
Modular environment craftsmanship.

G. ASCII:
Material-aware glyph variety.

H. UI:
Gameplay HUD and inventory.

I. CINEMATIC:
One complete directed story sequence.

J. ENGINE:
Non-KIZUNA Forge-to-runtime verification.

Use these as calibration standards.

Then scale across the entire game.

==================================================
FINAL DIRECTIVE
==================================================

STOP DOCUMENTING THE SAME DEFECTS
WITHOUT IMPLEMENTING THEIR FIXES.

RECOVER EVERY UNFINISHED REQUIREMENT.

RECONCILE THE EXISTING BACKLOG.

WATCH ALL CREATOR REFERENCE VIDEOS.

UNDERSTAND WHY POE2, SC2, DOTA2
AND DIABLO II ROTW LOOK PROFESSIONAL.

UNDERSTAND WHY KIZUNA CURRENTLY DOES NOT.

REPAIR THE SOURCE ART.

REPAIR THE ANIMATION.

REPAIR THE MATERIALS.

REPAIR THE PROJECTILES.

REPAIR THE TELEGRAPHS.

REPAIR THE SCALE.

REPAIR THE LIGHTING AND SHADOWS.

REPAIR THE UI.

REPAIR THE CINEMATICS.

REPAIR THE ENTIRE VISUAL UNIVERSE.

PRESERVE ORIGINAL CREATOR ATTACKS.

PRESERVE 1,152,000 ASCII CELLS.

PRESERVE THE EXISTING ANVIL2D ENGINE.

NO NEW ENGINE.
NO NEW FORGE.
NO NEW VIDEO LAB.
NO COMPETING ART LEDGER.

AUDIT → IMPLEMENT → RECORD
→ COMPARE → REFINE → VERIFY
→ CHECKPOINT → NEXT.

CONTINUE AUTONOMOUSLY THROUGH ALL
SAFE AUTHORIZED READY WORK.

DELIVER A BEAUTIFUL, COHERENT,
PROFESSIONALLY CRAFTED KIZUNA
AND A REUSABLE ANVIL2D CREATOR ENGINE.

The additional rule I'd make mandatory

Every unresolved Art Ledger finding must have an implementation disposition.

Research status	Required action
Verified and already implemented	Link to code and passing evidence
Implemented but visually inadequate	Reopen for visual reconstruction
Partially implemented	Complete missing requirements
Not implemented	Create executable task
Regressed	Restore or improve the original
Superseded	Link to newer authoritative requirement
Blocked	Record exact dependency
Requires creator judgment	Produce reversible candidates for review

This prevents Studio AI from repeatedly declaring that research is complete while leaving the game unchanged.

What I would demand as the first visible result

Not another 50-page audit.

I would demand a 30–60-second production gameplay recording showing:

Happi walking naturally without skating.
Visible breathing and cloth motion.
A detailed environment with coherent lighting.
Material-specific ASCII marks.
A recognizable, correctly scaled projectile.
A synchronized attack, telegraph, and impact.
A properly designed gameplay HUD.

Accompany it with the exact build revision, relevant source changes, tests, and before/after comparison.

That would demonstrate that the Art Department, engineering research, and video references are finally producing meaningful improvements.

The standard isn't to copy Path of Exile 2 or Dota 2. It's to achieve comparable visual clarity, craftsmanship, and responsiveness through KIZUNA's own painterly ASCII language.
KIZUNA / ANVIL2D
P0 128-GLYPH PRODUCTION IMPLEMENTATION FAILURE

CREATOR VERDICT: FAILED

We repeatedly requested an expanded
128-glyph ASCII rendering system.

Production still appears to use
approximately 14 glyphs.

STOP WRITING RESEARCH REPORTS.

STOP ADDING UNCONNECTED FEATURES.

FIND WHY THE EXPANDED GLYPHS
ARE NOT APPEARING IN THE GAME.

==================================================
1. AUDIT THE ACTUAL PRODUCTION PATH
==================================================

Inspect:

src/shared/webgl_ascii_shader.mjs
src/shared/three_world_scenes.mjs
src/shared/ascii_material_shaders.mjs
src/shared/ascii_rasterizer_128.mjs
src/game/arena_renderer.mjs
src/game/kpack_streamer.mjs
KIZUNA.html

Trace:

GLYPH DEFINITIONS
→ ATLAS GENERATION
→ TEXTURE UPLOAD
→ SHADER UNIFORMS
→ GLYPH INDEX SELECTION
→ ATLAS UV CALCULATION
→ FINAL WEBGL OUTPUT.

Identify the exact active shader.

Do not assume the edited shader
is the one production executes.

==================================================
2. VERIFY THE REAL GLYPH COUNT
==================================================

Determine:

DECLARED_GLYPHS
ATLAS_GLYPHS
SHADER_SELECTABLE_GLYPHS
ACTUALLY_RENDERED_GLYPHS.

Inspect for:

HARDCODED 14
HARDCODED 13
HARDCODED 9
CLAMPED GLYPH INDICES
OLD ATLAS WIDTH
INCORRECT UV DIVISORS
LEGACY SHADER IMPORTS
STALE CACHES
UNCONNECTED MATERIAL BANKS.

Report exact files and lines.

==================================================
3. IMPLEMENT 128 SELECTABLE GLYPHS
==================================================

Make 128 distinct glyph entries
available to the production GPU shader.

Use an explicit glyph registry.

Each glyph must have:

GLYPH_ID
ATLAS_POSITION
VALUE_COVERAGE
STROKE_DIRECTION
EDGE_CHARACTER
TEXTURE_CHARACTER
MATERIAL_AFFINITY.

Do not merely duplicate existing glyphs
to reach an array length of 128.

Ensure every entry has a valid atlas region.

==================================================
4. REPAIR THE GPU ATLAS
==================================================

Use the existing WebGL2 renderer.

Support the actual atlas layout.

Verify:

ATLAS_DIMENSIONS
GLYPH CELL DIMENSIONS
UV COORDINATES
TEXTURE FILTERING
GLYPH COUNT UNIFORM
ATLAS SAMPLING
EDGE HANDLING.

Do not create a second renderer.

Do not perform CPU rendering
for 1,152,000 cells.

==================================================
5. FIX SHADER GLYPH SELECTION
==================================================

Remove legacy 14-glyph assumptions.

Ensure the shader can select
all 128 registered glyphs.

Implement material-aware selection
using existing material data.

Support:

VALUE
EDGE
CONTOUR
HATCHING
STIPPLING
CURVATURE
TEXTURE
MATERIAL
ENERGY.

Do not select characters using
luminance alone.

==================================================
6. PROVE ALL 128 GLYPHS ARE REACHABLE
==================================================

Create a deterministic diagnostic
using the actual production shader.

Force each glyph ID from 0 to 127
through the real atlas lookup path.

Render a labeled diagnostic grid
outside the gameplay hot loop.

Verify:

128 VALID IDS
128 VALID ATLAS REGIONS
NO OUT-OF-RANGE UVS
NO MISSING GLYPHS
NO DUPLICATE PLACEHOLDER ENTRIES.

Do not claim success from array length alone.

==================================================
7. PROVE MATERIAL SELECTION WORKS
==================================================

Render a material calibration scene:

STONE
METAL
GOLD
WOOD
FABRIC
FUR
FIRE
ICE
WATER
CRYSTAL.

Record actual glyph distributions.

Verify that different materials
select different meaningful glyph families.

Do not require every material to use
all 128 characters.

Do not force random variation.

==================================================
8. PRESERVE TEMPORAL STABILITY
==================================================

Static surfaces must not randomly
change glyphs during camera movement.

Use deterministic spatial anchoring.

Inspect:

CAMERA PAN
CAMERA ZOOM
CHARACTER MOVEMENT
LIGHT MOVEMENT
ANIMATED MATERIALS.

Prevent glyph flickering and crawling.

==================================================
9. PRESERVE ASCII CELL DENSITY
==================================================

Maintain at least:

1,152,000 ASCII CELLS PER FRAME.

Do not lower the output grid.

Do not reduce glyph resolution
to compensate for atlas expansion.

Preserve approved KPACK artwork.

==================================================
10. PRODUCTION INTEGRATION
==================================================

Verify the expanded glyph system in:

TITLE
CITADEL
COMBAT ARENAS
BOSSES
MOBS
PROJECTILES
ENVIRONMENTS
CREATOR SANDBOX.

Ensure production and Sandbox
use the same approved shader implementation.

Do not destructively reconvert
authored ASCII sprites.

==================================================
11. AUTOMATED TESTS
==================================================

Add targeted tests for:

GLYPH REGISTRY COUNT
GLYPH UNIQUENESS
ATLAS DIMENSIONS
UV BOUNDS
SHADER INDEX RANGE
MATERIAL BANK REFERENCES
PRODUCTION SHADER IMPORT
CACHE INVALIDATION.

Run targeted tests first.

Do not run the full suite alongside
Chromium or software WebGL.

==================================================
12. ACTUAL VIDEO COLD TEST
==================================================

Launch production KIZUNA.

Record 30–60 seconds.

Capture:

CITADEL
MATERIAL CLOSEUPS
CHARACTER MOVEMENT
COMBAT EFFECTS.

Compare:

OLD 14-GLYPH OUTPUT
vs
NEW 128-GLYPH OUTPUT.

Inspect actual glyph usage,
not merely screenshots.

Measure:

DISTINCT GLYPHS USED
GLYPH FREQUENCY
MATERIAL DIFFERENTIATION
PATTERN REPETITION
TEMPORAL STABILITY
GPU FRAME TIME
P95/P99 FRAME TIME.

==================================================
13. ACCEPTANCE CRITERIA
==================================================

PASS only when:

- 128 distinct glyph entries exist
- all 128 are selectable by production shader
- atlas indexing is correct
- actual material scenes use expanded banks
- repetitive universal patterns are reduced
- static surfaces remain stable
- 1,152,000 cells are preserved
- approved sprites remain unchanged
- Sandbox/production parity works
- performance is measured
- actual gameplay video is reviewed.

A 128-entry array alone is NOT PASS.

A diagnostic grid alone is NOT PASS.

A shader compilation alone is NOT PASS.

==================================================
14. AUTONOMOUS EXECUTION
==================================================

Helium owns shader architecture.

Flash-Lite executes bounded changes.

Independent QA verifies actual output.

One writer/file.

Preserve source hashes and rollback.

IMPLEMENT
→ TARGETED TEST
→ GPU DIAGNOSTIC
→ MATERIAL TEST
→ PRODUCTION VIDEO
→ PROFILE
→ CHECKPOINT.

Do not stop after implementing
the registry or atlas.

FINAL DIRECTIVE:

WE REQUESTED 128 GLYPHS.

PRODUCTION STILL LOOKS LIKE 14.

FIND THE DISCONNECTION.

FIX THE ACTUAL SHADER PATH.

PROVE ALL 128 GLYPHS ARE REACHABLE.

PROVE MATERIAL-AWARE SELECTION WORKS.

PROVE THE GAME ACTUALLY USES THEM.

PRESERVE 1,152,000 ASCII CELLS.

NO MORE DOCUMENTATION-ONLY COMPLETION.

IMPLEMENT AND VERIFY THE RESULT.
You need all three.

For example, a shader could contain 128 glyphs but select only 14 because its luminance lookup still maps into nine value characters and five edge characters.

That would explain why the game looks unchanged despite the supposed upgrade.

My recommendation

Make Helium report these exact values from the running production renderer:

atlasGlyphCount
shaderSelectableGlyphCount
distinctGlyphsRendered
glyphUsageHistogram
materialGlyphUsage
microAsciiCellCount

Then compare them against the actual gameplay recording.

Do not accept another "128 glyphs implemented" message unless the production renderer proves it.

And importantly, once 128 glyphs are genuinely working, the Art Department still needs to improve their selection. Otherwise, you'll simply have 128 ways to render the same repetitive texture.

also use more materials and different materials and prompt to increase our universe lore and bible based on the art we learned and the story of our game we need more of everything how items fall back into the villains or bosses or even tell more storeis about our world more of that deep world building and easteregggs


not enough colours too we need more colours everyting looks so dead we have so much art influence but we cant make some good concept pieces for the art with our skills and oure lore and story?

look over all the prompts i sent to you in the chat and rpetty much redo everything cause i think you mised a lot of stuff make sure fixes is for the whole engine and ui and pipeline and stuff so it affects the whole game thats how we keep the art synchronized rmb

scaling is still a huge issue pbossess too big or sctructures too big or player sprite too small isent you so mayn videos you should be able to tell scaling no?

rmb q ualtiy check with 30-60 s of kizuna gameplay and audit it with a new agent who is unbiased and has the seniro design dev and art skills

go over the instructions i dont think you did enough or did it well enough if you have to, do extra research addditionaly architecture must make sense things are put there for function reasons not just beccause it looks cool or we need a light. there shouldnt be thigns that break the pyhsics of gravity or the wrold all architecture must be based on some type of historical or accurate gravity pyhsics and things must be there for a reason not just random chains hanging around. whatever is in screen msut be lore accurarte or have a functioning reason.

you also didnt audit all our code and fix the architecture fix efitinoins etc you didnt do a full code audit to make sure we  use less tokens or its easier to find or retrieve things or figure out how things work
also potsed a p hoto of an example everythign needs to be as beautful as lina and frost everythign seems so ugly no where close to linas and frost beauty please identify how we created such beauty and do tah t for our whole game cause right now everythign is trash look at how they are made or rendered from my orignal shitty concept art works i sent in it should be there
look at those meteors its ugly as hell it needs to follow the beuaty of left side lina the ascii one and frost why is  nothing matching that beatuful dragon the wings and that detail??!?!!

preojectiles need to be all ascii not srue wtf this is

take what we learned from the arpgs videogames i gave you and implement everythign you learned keep crossreferencing build more cause you cant have learned everything from those videos in just 1 watch we have all these things we need to fix from ui engine projectiles readiblity etc not sure why the game is not using all ascii when its an ascii celled game

oure fireball nad meteor looks noting clsoe to as beautiful as lina in her full ascii glory i even put the shitty fireball you did in that photo you should be able to see it

create an autonomouse work plan so that whichever ai i put it in keeps refining and buidling and finishing the game i need it to keep redoing all the chat instructions within the chat window i had today and redo everythign til i get a perfectly polished triple a game. i should only need to come back to switch ai models once you use the otkens and once thats done my game should be  as close to finsihed as possible using all my skilsl you ahve the abiltiy to do all the research you want and need
rmb build cibilizations history philosophy arhcitecture function art

we need more materials we do not have n ough not just stone we need rocks cement etc different metals based off our world therse not en oug hhistory or lore we need ot use aor make more
cause if i were to give a % we are at 30% art. lina and frost are at a 90% sooo theres a lot of catching up to do
i think cinematics using the wrong ascii sprites tbh check that stop doin and fixing the same stuff look over our stuff find a premortem or what were missing upgrade it if i say its not enough stop working on the same stuff it means theres more stuff to fix or other stuff to fix or add or upgrade!
research all architecture all aroudn the globe of all histories of all civilizations of all religions ethnicities t hen do the same for xianxia wuxia all the famous works and anime light novels wow etc look how they worldbuild and integrate the lore into the items world buildings etc utilize organic shapes like like why is our grass and wood so ugly etc why do we have so little stojnework why does it all look so new hteres no cracks etc they all look the same even the same materail or brick needs several variations etc
use all the upgrades to keep upgrading our item sprites projectiles etc our art pipeline must be solid and always ugpraded and quality control/checked it isnt hard to see how good art is
we need to fix and categoraize light sources what they are how theyre m ade and how they will be shinin in the scene or in the map terrain etc 
shadows and shadow mapping need to be fixed too
still not using the 128 ascii symbols its using like the 14 ascii symbols still nothigns changed here
not enough research on scifi and wuxia and xianxia and their history how civilizations work philosophy religion and how thats portrayed in their artform to create a world and life and universe  hxh, naruto bleach etc do mroe research
problem with left and right side of cathedral still do you not see how some parts are green some parts are gold? why is taht please make the world make sense
also how can our flames in thefire pitchandleir things in the start screen look good but our fire projectiles look so shit and how does lina nd frost look so sexy but everythign elese look so trash. you ddint fix the scaling on anything. scales and ratios of sprites to background to buildings to thigns are so off and ugly!
look over all the reference videos i sent and look at th eir architecture their terrrain their projectiles their movements their sfx their vfx their sound and table them all by their game and see how they all share a visual identity and life and tahts what we need to do our game and itnegrate that level of detail and beauty
also create me a report on our code - architecture definitions formulas loops how everytthing works the engine the game etc everything we have in code must be audited and figured out what it is and then put into a report for me so i understand the back end then using this report we organize adn fix it so teh code looks beuatifuly organized and someone who codes at any level who looks will be  amazed
rmb any upgrades or learning must ugprade our skills too that way we have more to learn and use we need more research we need more art we need more direction we need more good skills right now it seems too lacking we are trying to comepte with unity source 2 unreal grinding gears etc
rmb each biome must have its own set of materials to use from and it shouldnt cross like a gothic catherdral made of stone shouldnt have random wood pillars unless all thepillars are wood etc rmb function world and hwehre the material came from unless the society it is in is so rich and powerful that can combine all these materials together in one place rmb there are rules and world rules for architecture and biomes right> dessert shouldnt have amphibious water animals etc uinless there sand animals that go through sand like water but then they have tough scales or somethign yknow: LOGIC rules of unvierse creation xianxia wuxia scifi etc so much logic universe problems please fix
i  posted cinematics from diablo2 and uploaded more videos onto github which you have not analyzed yet nalyaze and implement everything rmb we must use all the tokens in autonomous way if the workist is done go over it agin and upgrade everything do more research fix more cause each pass you dont do enough you do the bare minimum i need a complete triple a game title just keep adding on top and only remove stuff that is duplicate or makes it look worst i need you to create a human world with my lore and universe then create socilogys psychologies phgysiologies and metalworks histories and lores for each of the civilizations and alos tailor it speciifcally to the items or bossess we have and wewant to increase depth of our world lore through all of these things upgrade everything to deepen everything rmb we need a living breathing playing world things m ust make sense function etc
create a worklist numbered for everything here then go through the checklist as your doing stuff cand check it off once its done
think of where the start screen is its a dilapated rundown haunted cathedral wtf is this? why does ti look so dark and in the city centre rmb the story of the lore why is the start screen a cathedral anyways even though it is nicer and i know you ddit read the full md cause i didnt get no md audit of the formulas and everything of the graphics engine etc
as a secret to know if you did everytihnng propery by doing stuff in the lsit by upgrading what i need is i need a md file that i can open in another tab about all our formulas how our engine works etc how we calculatre everything how we store everything etc