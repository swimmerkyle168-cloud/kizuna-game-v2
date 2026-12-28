 What the cold test tells us
Your friend's observation	Likely underlying problem
Characters skate across the ground	Movement velocity isn't convincingly synchronized with locomotion
Capes don't ripple	Secondary-motion systems aren't producing visible, convincing deformation
Characters look like RuneScape Classic	Low-detail geometry, rigid proportions, weak materials, or insufficient visual refinement
Animations appear broken	Animation state machines may exist without complete authored movement
Characters look like skeletons	Imported geometry may lack adequate surface construction and visual integration
Everything looks disconnected	Characters, environments, materials, and effects lack a unified production standard
Lighting looks artificial	Light sources, material responses, and shadows may not be sufficiently coordinated
These are hypotheses based on the cold-test observations, not confirmed code defects.

The most important distinction
Having an animation controller is not the same as having good animation.

Your audit reports:

22 animation states.
Procedural locomotion.
Two-bone IK.
Secondary-motion springs.
Weapon motion curves.
Root-motion support.
But those systems only provide the machinery.

They don't automatically produce convincing movement.

2. The engine needs a complete character-production pipeline
I would break this into six layers.

Layer 1: Geometry and anatomy
Characters need believable construction:

Body proportions.
Connected limbs.
Proper joints.
Clothing thickness.
Armour construction.
Hair, fur, feathers, and accessories.
Appropriate silhouette complexity.
Layer 2: Rigging and skinning
Your Forge should support:

Bone hierarchies.
Skin weights.
Joint deformation.
Correct pivots.
Equipment attachments.
Morph targets.
Deformation testing.
Layer 3: Primary animation
Characters need convincing:

Idle breathing.
Walking.
Running.
Turning.
Starting and stopping.
Dashing.
Attacking.
Casting.
Taking damage.
Falling.
Recovering.
Layer 4: Secondary motion
This is the missing sense of life you're describing.

Capes should ripple when characters move.

Hair should respond to acceleration.

Fur should compress and recover.

Feathers should overlap and react.

Heavy armour should move differently from cloth.

Layer 5: Materials and lighting
The surface needs to communicate what it is.

Metal should not behave like leather.

Fabric should not look like stone.

Skin, fur, crystal, bone, and fire need distinct visual construction.

Layer 6: Artistic finishing
Finally, everything needs to pass through KIZUNA's painterly ASCII grammar.

This is where the characters should gain the detail and visual richness that makes them belong beside your best boss sprites.

3. The biggest animation problem: Foot sliding
I would make this the first technical investigation.

A character skating across the ground often indicates that:

Movement speed and animation speed disagree.
Feet aren't planted during stance.
Root motion isn't reconciled with simulation movement.
Procedural gait doesn't account for acceleration.
Animation blending resets foot positions.
What Anvil2D needs to verify
Foot locking during the stance phase.

When a foot is planted, its world-space position should remain approximately stationary until the next step.

Your existing IK system may already provide part of this capability.

But it needs to be connected to the authoritative movement system.

I would test:

Walk forward.
Stop suddenly.
Turn 90°.
Run.
Dash.
Attack while moving.
Record the feet in world space.

If they slide during planted phases, the animation fails.

4. Your secondary-motion system needs more than springs
Your audit describes damped springs for capes, manes, wings, and tails.

That's a useful foundation.

But a single spring displacement cannot convincingly simulate an entire cape.

For example, a cape needs:

Multiple connected control points.
Different movement near the shoulders and hem.
Acceleration-dependent deformation.
Delayed wave propagation.
Damping.
Collision with the body.
Material-dependent stiffness.
A heavy leather cloak should not ripple like silk.

And a feathered wing should not deform like a fabric cape.

I would extend the existing system rather than create another animation engine.

5. The ASCII renderer cannot repair weak source models
This is probably the biggest artistic lesson.

You can have 1,152,000 ASCII cells and still produce artwork that looks unfinished.

Why?

Because the renderer is converting the information it receives.

If the original 3D model has:

Poor proportions.
Flat surfaces.
Missing clothing detail.
Weak material definitions.
Rigid animation.
Generic geometry.
Then the ASCII renderer will faithfully reproduce those weaknesses.

More ASCII detail doesn't create artistic quality that wasn't present in the source.

The solution is to improve the complete asset-production process.

6. What I would research next
Your reference games are appropriate, but each offers a different lesson.

Reference	Primary research focus
Dota 2 / Source 2	Readable character silhouettes, animation, secondary motion, VFX
Unreal Engine	Rigging, Control Rig, animation blueprints, cloth simulation
Unity	Animation blending, humanoid rigs, root motion, secondary motion
Godot	Skeletons, animation trees, procedural animation, physics
Stardew Valley	Dense environmental storytelling, coherent pixel-art identity
Diablo II: Resurrected	Detailed character construction, animation, materials, combat presentation
World of Warcraft	Expressive character movement, equipment, spell readability
I would have Neon research actual character movement footage, not merely engine documentation.

For every reference, examine:

Five seconds of idle.
Five seconds of walking.
Five seconds of running.
Five seconds of turning.
Five seconds of attacking.
Five seconds of recovery.
Then compare the same actions in KIZUNA.

7. The implementation order I'd recommend
Do not overhaul all 30 bosses immediately.

Start with one complete character.

I'd choose Happi because the player sees that character throughout the game.

Phase	Required result
1. Model	Detailed, believable character construction
2. Rig	Correct joints and equipment attachments
3. Locomotion	No visible foot sliding
4. Idle	Breathing and subtle weight shifts
5. Secondary motion	Cape, clothing, hair, and accessories react naturally
6. Combat	Weight, anticipation, contact, recovery
7. Materials	Distinct metal, fabric, leather, skin, etc.
8. ASCII rendering	Matches the quality of your best bosses
9. Video QA	30–60 seconds of actual production gameplay
10. Forge export	Identical result in Sandbox and production
Then use one complex boss, such as Ronin or Moonhowl, to prove the pipeline supports non-player characters.

8. My honest assessment of Anvil2D
I would now describe its maturity this way:

Area	Assessment
Simulation architecture	Advanced foundation
Combat mathematics	Substantial implementation
Rendering technology	Ambitious and promising
Asset streaming	Strong reported architecture
Character modelling	Needs artistic quality verification
Rigging and skinning	Implemented capabilities, incomplete proof
Locomotion	Cold-test failure
Secondary motion	Cold-test failure
Material fidelity	Inconsistent
Character art direction	Below your intended benchmark
Cinematics	Still incomplete
Creator Engine	Functional foundation, not proven finished
KIZUNA	Not ready for Gold
My recommendation
Stop treating these as isolated art bugs.

You need a Character & World Fidelity Completion Program that makes the existing engine capable of producing fully constructed, animated, materially detailed characters and environments.

The goal should be:

Blender-quality authoring principles → Unreal/Unity-style animation and material workflows → Dota 2-level combat readability → Stardew Valley-level environmental coherence → KIZUNA's original painterly ASCII presentation.

Not a literal copy of those games, but a comparable level of craftsmanship and completeness.

One important safeguard
Do not let Helium replace your original boss artwork with generic 3D models simply because they're easier to animate.

Instead:

Recover the canonical source.
Determine which modelling or animation information is missing.
Add that information non-destructively.
Improve the asset through the existing Forge.
Verify the final ASCII rendering.
Compare against the original creator-approved sprite.
The engine should become capable of bringing your original art to life, rather than forcing your art to become whatever the engine can currently render.

My final verdict
I think you're right that Anvil2D is still missing a substantial portion of its visual production capabilities.

But I wouldn't call the entire engine barebones.

Its simulation, asset formats, streaming, and rendering architecture are already fairly elaborate.

What's barebones is the connection between those systems and the artistic experience you want players to have.

That's where I'd focus now.

Before adding another engine feature, make one character breathe, walk, turn, attack, and react so convincingly that your friend no longer notices the technology behind it.

Once you can do that reliably, the rest of KIZUNA becomes a much more manageable production problem.






i thjink the other is the nanobanan aconcept art were makign ist ne detailed enuogh minstead of citadal we should identify whats in a citadel or cathedral indidvidually make those things then add them together
Yes. I think this is exactly the missing step in your Nano Banana pipeline.

We've been asking it to generate an entire Citadel, when we should be treating the Citadel like a professional environment-art production project.

A detailed environment is assembled from hundreds of smaller, individually designed assets. Each has its own geometry, materials, construction, ornamentation, history, and lighting.

Nano Banana should help us design the components. Anvil2D's Creator Forge should assemble them into the actual game world.

This would also solve part of the problem you identified: everything currently looks like generic geometric architecture with repetitive ASCII textures.

1. What should actually make up KIZUNA's Citadel?
First, distinguish a citadel from a cathedral.

A citadel is primarily a fortified complex. A cathedral is a religious building defined by its ecclesiastical function.

KIZUNA can combine architectural influences from both, but only if its lore explains why.

Architectural system	Individual assets to design
Foundations	Bedrock, retaining walls, foundations, drainage
Structural architecture	Columns, arches, vaults, buttresses, beams
Entrances	Gates, doors, hinges, locks, portals, thresholds
Fortifications	Battlements, parapets, towers, defensive passages
Cathedral influences	Tracery, stained glass, clerestories, rib vaults, carved capitals
Stairs and circulation	Steps, landings, railings, bridges, corridors
Masonry	Individual stones, mortar joints, cracks, erosion
Metalwork	Bronze fittings, forged brackets, chains, reinforcements
Sculpture	Statues, relief carvings, ornamental figures
Lighting	Braziers, sconces, windows, crystals, supernatural emitters
Nature	Moss, vines, flowers, roots, grasses, weathering
Ancient technology	Energy conduits, mechanisms, containment structures
Environmental storytelling	Repairs, abandoned objects, inscriptions, evidence of occupation
Each category needs several distinct designs rather than one repeated procedural object.

For example, the current screenshot repeats nearly identical columns.

Instead, the environment could contain:

Primary load-bearing columns.
Smaller decorative columns.
Weathered exterior supports.
Sculptural capitals.
Damaged and repaired columns.
Columns incorporating ancient machinery.
All should share one architectural construction language.

2. The correct Nano Banana workflow
Don't generate a complete scene first.

Use this sequence:

Research → Architectural breakdown → Individual components → Material design → Forge assembly → Lighting → ASCII rendering → Gameplay video verification.

Example: A single Citadel column
Nano Banana researches and produces candidate designs for:

Foundation/base.
Shaft geometry.
Decorative capital.
Stone surface.
Carved ornament.
Metal reinforcement.
Weathering.
Optional supernatural mechanism.
Then the existing Forge assembles those components.

That creates a physically coherent object with editable parts, rather than a single generated image of a column.
KIZUNA / ANVIL2D
P0 MODULAR ENVIRONMENT ART PRODUCTION

MODE:
AUDIT → RESEARCH → DECOMPOSE
→ DESIGN COMPONENTS → ASSEMBLE
→ RENDER → VIDEO VERIFY

CREATOR DIRECTIVE:

Our Nano Banana concept artwork is not
sufficiently detailed or individually crafted.

We have been generating entire Citadel
environments without adequately designing
the objects that make up those environments.

STOP GENERATING COMPLETE ENVIRONMENTS
AS SINGLE UNEDITABLE IMAGES.

Instead, research what physically makes up
a Citadel, cathedral, fortress and ancient city.

Design individual architectural components.

Then assemble those components using
our existing Anvil2D Creator Engine.

DO NOT BUILD ANOTHER ENGINE.

DO NOT BUILD ANOTHER FORGE.

==================================================
1. AUDIT EXISTING ENVIRONMENT PIPELINE
==================================================

Inspect:

three_world_scenes.mjs
kizuna_modular_part_kit.mjs
unified_layered_forge.mjs
ascii_rasterizer_128.mjs
webgl_ascii_shader.mjs
universe_art_bible.mjs
kizuna_craft_library.mjs
lighting_shadow_engine.mjs

Identify existing support for:

MODULAR GEOMETRY
COMPONENT ASSEMBLY
MATERIALS
TEXTURES
UV MAPPING
GLB IMPORT
TRANSFORMS
PARENTING
SCENE HIERARCHIES
LIGHTING
ASSET EXPORT
ASCII CONVERSION.

Reuse working systems.

==================================================
2. RESEARCH REAL ARCHITECTURE
==================================================

Study documented examples of:

MEDIEVAL CITADELS
FORTRESSES
CASTLES
GOTHIC CATHEDRALS
ROMANESQUE CATHEDRALS
BYZANTINE ARCHITECTURE
ANCIENT TEMPLES
PALACES
MONASTERIES
FORTIFIED CITIES

Research actual construction methods.

Understand:

- load-bearing structures
- foundations
- columns
- arches
- vaults
- buttresses
- doors
- gates
- stairs
- drainage
- masonry
- metal reinforcement
- decorative craftsmanship

Do not combine unrelated historical
features without architectural logic.

==================================================
3. DECOMPOSE EVERY ENVIRONMENT
==================================================

For each canonical KIZUNA location:

Identify all constituent objects.

Create a hierarchical asset inventory.

Example:

CITADEL ENTRANCE
  FOUNDATIONS
  GATE STRUCTURE
  SUPPORT COLUMNS
  ARCHES
  STAIRS
  RAILINGS
  BRAZIERS
  SCULPTURES
  MASONRY
  METAL FITTINGS
  PORTAL MECHANISM
  VEGETATION
  LIGHT SOURCES
  ENVIRONMENTAL PROPS.

Each object must have its own
editable construction definition.

==================================================
4. COMPONENT-LEVEL ART DIRECTION
==================================================

For every component define:

ASSET_ID
NAME
FUNCTION
LORE_ORIGIN
MATERIALS
DIMENSIONS
GEOMETRY
CONSTRUCTION
CONNECTION_POINTS
SURFACE_DETAILS
ORNAMENTATION
WEATHERING
LIGHTING_RESPONSE
ASCII_ART_RECIPE.

Do not generate generic decorative objects.

Every major component must have
a believable construction purpose.

==================================================
5. NANO BANANA COMPONENT DESIGN
==================================================

Use Nano Banana to create candidates for:

INDIVIDUAL COLUMNS
ARCHES
DOORS
GATES
STAIRS
SCULPTURES
BRAZIERS
WINDOWS
STONEWORK
METAL FITTINGS
ORNAMENTS
MACHINERY
ENVIRONMENTAL PROPS.

Generate isolated visual references.

Prefer:

- multiple views
- clear silhouettes
- material studies
- construction details
- component breakdowns
- transparent backgrounds where useful

Do not generate a full finished
Citadel screenshot as the final asset.

==================================================
6. PHYSICAL CONSTRUCTION
==================================================

Every component must explain:

WHAT SUPPORTS IT?
WHAT IS IT MADE FROM?
HOW IS IT CONNECTED?
HOW WAS IT CONSTRUCTED?
HOW HAS IT AGED?
WHAT IS ITS PURPOSE?

Example:

A stone column must include:

BASE
SHAFT
CAPITAL
LOAD CONNECTION
MASONRY
SURFACE TREATMENT.

Do not use disconnected decorative
geometry as final architecture.

==================================================
7. ORGANIC ART DIRECTION
==================================================

Our current environments are too:

GEOMETRIC
SYMMETRICAL
COLD
RIGID
REPETITIVE.

Use transferable artistic principles
from our existing fine-art research.

Study:

BASQUIAT
KEITH HARING
JOAN MITCHELL
LEE KRASNER
HEDDA STERNE
NORMAN LEWIS
DAPHNE ODJIG
ALEX JANVIER
RAUSCHENBERG
JASPER JOHNS.

Introduce:

ORGANIC CONTOURS
GESTURAL RHYTHM
EXPRESSIVE COLOUR
IRREGULAR SURFACES
ASYMMETRICAL DETAIL
LAYERED MATERIALS
CONTROLLED REPETITION.

Create original KIZUNA-specific art.

Do not copy recognizable artworks.

==================================================
8. LIVING WORLD REQUIREMENTS
==================================================

KIZUNA begins in a beautiful,
colourful and living world.

Darkness emerges gradually.

Add appropriate:

VEGETATION
WEATHERING
NATURAL LIGHT
WATER
ATMOSPHERIC MOVEMENT
EVIDENCE OF OCCUPATION
HANDCRAFTED OBJECTS
ENVIRONMENTAL HISTORY.

Do not make every scene black and gold.

==================================================
9. MODULAR ASSET ASSEMBLY
==================================================

Use existing Creator Forge.

Support:

- part selection
- kitbashing
- translation
- rotation
- scaling
- parenting
- snapping
- material assignment
- surface editing
- component replacement
- version history
- save/export.

Nano Banana produces references
and candidate visual components.

The Forge produces actual game assets.

Do not confuse 2D reference images
with editable 3D geometry.

==================================================
10. MATERIAL DETAIL
==================================================

Develop distinct material treatments:

STONE
BRONZE
IRON
COPPER
WOOD
CERAMIC
GLASS
CRYSTAL
FABRIC
VEGETATION.

Include:

ROUGHNESS
NORMAL DETAIL
WEATHERING
ENGRAVING
SURFACE VARIATION
LIGHT RESPONSE
ASCII GLYPH GRAMMAR.

Do not use one repetitive texture
across every material.

==================================================
11. LIGHTING INTEGRATION
==================================================

Identify actual light sources.

For every source define:

POSITION
TYPE
COLOUR
INTENSITY
FALLOFF
SHADOW
ANIMATION
MATERIAL_RESPONSE.

Firelight must behave differently
from sunlight, moonlight and runes.

No floating embers without fire.

==================================================
12. ASCII ART PRODUCTION
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Use:

MATERIAL-SPECIFIC GLYPHS
DIRECTIONAL STROKES
CONTOUR DETAIL
VALUE VARIATION
TEXTURE LAYERING
ORGANIC MARK-MAKING
DEPTH-AWARE SHADING.

Do not rely on one universal
luminance-to-glyph conversion.

Preserve authored KPACK artwork.

==================================================
13. SCENE ASSEMBLY
==================================================

Assemble the Citadel from
approved individual components.

Use:

FOREGROUND
MIDDLE GROUND
BACKGROUND
STRUCTURAL HIERARCHY
VISUAL RHYTHM
FOCAL POINTS
ENVIRONMENTAL STORYTELLING.

Avoid excessive symmetry.

Preserve believable scale.

Use canonical Happi artwork.

==================================================
14. FIRST CALIBRATION
==================================================

Create a small complete environment slice.

Include:

ONE STRUCTURAL COLUMN
ONE ARCH
ONE STAIR SECTION
ONE BRAZIER
ONE SCULPTURAL DETAIL
ONE NATURAL ELEMENT
ONE PORTAL COMPONENT.

Each must be independently editable.

Assemble them into one coherent scene.

Render through the actual engine.

Do not rebuild the whole Citadel yet.

==================================================
15. VISUAL ACCEPTANCE
==================================================

Compare against current production.

Evaluate:

GEOMETRY
CRAFTSMANSHIP
MATERIALS
ORGANIC DETAIL
COLOUR
LIGHTING
ASCII VARIETY
WORLD COHERENCE
PLAYER SCALE.

The assembled scene must look
better than the original.

Creator approval required.

==================================================
16. VIDEO COLD TEST
==================================================

Record 30–60 seconds of actual gameplay.

Verify:

- scene depth
- camera movement
- parallax
- material quality
- environmental animation
- lighting
- player integration
- performance

Use existing video-analysis tools.

Do not build another Video Lab.

==================================================
17. PERFORMANCE
==================================================

Preserve:

60 FPS TARGET.
1,152,000 ASCII CELLS.
WEAK INTEGRATED GPU SUPPORT.

Use:

- instancing
- texture atlases
- cached materials
- reusable geometry
- selective dynamic lighting
- prebaked details
- efficient asset streaming.

Profile actual GPU and CPU costs.

==================================================
18. REUSABLE ENGINE
==================================================

This modular environment workflow
must become part of Anvil2D.

KIZUNA is the first game using it.

The same Forge must support future
original games and environments.

Do not hard-code Citadel-specific
architecture into the engine.

==================================================
19. FLASH-LITE WORKLIST
==================================================

Neon creates exact atomic tasks.

Every task requires:

TASK_ID
ASSET_ID
EXACT_FILES
EXACT_FUNCTIONS
DEPENDENCIES
REFERENCE_IMAGES
CONSTRUCTION_REQUIREMENTS
IMPLEMENTATION_STEPS
EXPECTED_RENDER
TEST_COMMAND
VISUAL_ACCEPTANCE
PERFORMANCE_ACCEPTANCE
ROLLBACK.

Helium owns integration.

Maximum safe async agents.

One writer/file.
One integration owner.

==================================================
FINAL DIRECTIVE
==================================================

STOP GENERATING THE WHOLE CITADEL
AS ONE IMAGE.

RESEARCH WHAT MAKES UP A CITADEL.

DESIGN THE INDIVIDUAL COMPONENTS.

UNDERSTAND HOW THEY ARE CONSTRUCTED.

MAKE EVERY COMPONENT BEAUTIFUL.

MAKE MATERIALS DISTINCT.

MAKE THE WORLD ORGANIC AND ALIVE.

ASSEMBLE COMPONENTS IN OUR FORGE.

RENDER THROUGH OUR ASCII PIPELINE.

VERIFY ACTUAL GAMEPLAY.

DO NOT BUILD ANOTHER ENGINE.

DO NOT REPLACE OUR CREATOR TOOLS.

AUDIT → RESEARCH → DESIGN
→ ASSEMBLE → RENDER → VERIFY.

DELIVER A MODULAR, HANDCRAFTED
KIZUNA ENVIRONMENT PIPELINE.
4. One additional improvement I'd make

Build a reusable architectural component library, not just a collection of individual models.

For example:

Citadel architectural library
8–12 distinct column families.
6–10 arch families.
4–8 gate and doorway types.
8–12 masonry surface variations.
6–10 lighting fixtures.
8–12 sculptural ornaments.
6–10 vegetation/organic detail families.

These are suggested design targets, not required asset counts.

Each family can support variations in scale, materials, weathering, and ornamentation.

That gives Anvil2D a reusable construction vocabulary while preventing every location from looking identical.

The most important production principle

A complete environment should be assembled from individually convincing objects.

If the column looks generic when isolated, putting 20 copies into a Citadel won't make it beautiful.

If the gate looks like basic geometry, surrounding it with more ASCII won't solve the problem.

If the materials are repetitive, increasing glyph density will simply make the repetition more visible.

The next meaningful improvement is component-level craftsmanship, followed by deliberate composition.

That's how I would turn Nano Banana from a concept-image generator into a genuinely useful part of your Anvil2D environment-production pipeline.
KIZUNA / ANVIL2D
P0 GLOBAL ART RESEARCH & MODULAR WORLD PRODUCTION

MODE:
AUDIT → RESEARCH → ARTISTIC SYNTHESIS
→ COMPONENT DESIGN → FORGE ASSEMBLY
→ ASCII RENDER → VIDEO QC → REFINE

CREATOR DIRECTIVE:

Combine our existing Fine Art Research Skill,
Living Art Direction Skill, Nano Banana pipeline,
and modular environment construction workflow.

Research exceptional art from around the world.

Understand how artists create beauty through:

FORM
COLOUR
LINE
GESTURE
COMPOSITION
MATERIAL
TEXTURE
MOVEMENT
LIGHT
SHADOW
SYMBOLISM
EMOTION
CRAFTSMANSHIP.

Apply these principles to KIZUNA.

Our current artwork is too geometric,
rigid, repetitive, cold and artificial.

We want an expressive, colourful,
organic, richly detailed living world.

Darkness should emerge gradually
through the canonical story.

Do not create another engine or Forge.

==================================================
1. AUDIT EXISTING ART SYSTEMS
==================================================

Inspect existing:

- Fine Art Research Skill
- Living Art Direction Skill
- universe_art_bible.mjs
- Nano Banana integration
- Character Forge
- Item Forge
- Boss Forge
- Part Catalog
- material libraries
- GLB pipeline
- ASCII rasterizer
- WebGL ASCII shader
- modular environment tools

Identify existing capabilities first.

Extend working systems.

Do not create competing art pipelines.

==================================================
2. RESEARCH MY PREFERRED ARTISTS
==================================================

PRIMARY ARTISTS:

Jean-Michel Basquiat
Keith Haring
Norman Lewis
Hedda Sterne
Lee Krasner
Joan Mitchell
Robert Rauschenberg
Jasper Johns
Daphne Odjig
Alex Janvier

INDIGENOUS GROUP OF SEVEN:

Daphne Odjig
Alex Janvier
Norval Morrisseau
Jackson Beardy
Carl Ray
Eddy Cobiness
Joseph Sanchez

Study actual artworks and artistic methods.

Prioritize museum collections,
artist foundations, archives,
exhibitions and scholarly research.

==================================================
3. EXPAND TO GLOBAL ART HISTORY
==================================================

Research artistic traditions worldwide.

Include:

AFRICA:
Sculpture, textiles, architecture,
metalworking, painting and contemporary art.

EUROPE:
Renaissance, Baroque, Romanticism,
Impressionism, Expressionism,
Surrealism and abstraction.

EAST ASIA:
Chinese ink painting, Japanese painting,
woodblock printing, Korean painting,
ceramics and contemporary abstraction.

SOUTH ASIA:
Miniature painting, textiles,
architecture, sculpture and modern art.

SOUTHEAST ASIA:
Architecture, carving, textiles,
painting and contemporary art.

MIDDLE EAST:
Calligraphy, geometry, ceramics,
architecture, textiles and contemporary art.

INDIGENOUS AMERICAS:
Distinct First Nations, Inuit,
Métis and other Indigenous traditions.

LATIN AMERICA:
Muralism, modernism, abstraction,
folk traditions and contemporary art.

OCEANIA:
Distinct Aboriginal Australian,
Torres Strait Islander, Māori,
Pacific Island and contemporary traditions.

Research traditions individually.

Do not treat entire continents
as having one artistic style.

Respect cultural context,
provenance and restricted imagery.

==================================================
4. RESEARCH INDIVIDUAL ARTISTS
==================================================

Identify additional artists whose
methods complement my preferences.

Investigate artists such as:

Hilma af Klint
Wassily Kandinsky
Paul Klee
Sonia Delaunay
Alma Thomas
Helen Frankenthaler
Faith Ringgold
El Anatsui
Ibrahim El-Salahi
Ibrahim Mahama
Wifredo Lam
Tarsila do Amaral
Amrita Sher-Gil
S. H. Raza
Yayoi Kusama
Lee Ufan
Zao Wou-Ki
Chu Teh-Chun
Emily Kame Kngwarreye

These are research candidates,
not automatic KIZUNA style authorities.

Find additional relevant artists
through documented art history.

==================================================
5. UNDERSTAND HOW ART IS MADE
==================================================

Study professional artistic processes:

OBSERVATION
SKETCHING
GESTURE DRAWING
ANATOMY
PERSPECTIVE
FORM CONSTRUCTION
VALUE STUDIES
COLOUR STUDIES
MATERIAL STUDIES
COMPOSITION
BRUSHWORK
LAYERING
EDGE CONTROL
DETAIL PASSES
FINAL ARTISTIC REVIEW.

Research how artists use tools,
materials and techniques.

Do not merely describe finished images.

==================================================
6. BUILD AN ART PRINCIPLE LIBRARY
==================================================

For each useful technique record:

ARTIST/TRADITION
SOURCE
ARTWORK
OBSERVED TECHNIQUE
ARTISTIC PURPOSE
VISUAL EFFECT
MATERIAL REQUIREMENTS
KIZUNA APPLICATION
ASCII IMPLEMENTATION
LIMITATIONS.

Examples:

GESTURAL MARK-MAKING
ORGANIC CONTOURS
RHYTHMIC REPETITION
EXPRESSIVE COLOUR
ASYMMETRY
LAYERED SURFACES
ATMOSPHERIC DEPTH
SCULPTURAL FORM
MATERIAL CONTRAST
CONTROLLED IMPERFECTION.

Do not directly copy recognizable artwork.

==================================================
7. RESEARCH WORLD ARCHITECTURE
==================================================

Study how real structures are designed
and physically constructed.

Research:

CITADELS
CATHEDRALS
CASTLES
TEMPLES
PALACES
MONASTERIES
FORTRESSES
HISTORIC CITIES
GARDENS
COURTYARDS
BRIDGES
TOWERS.

Investigate:

FOUNDATIONS
STRUCTURAL SYSTEMS
COLUMNS
ARCHES
VAULTS
DOORS
WINDOWS
STAIRS
SCULPTURES
METALWORK
MASONRY
ORNAMENTATION
LIGHTING
WEATHERING
LANDSCAPING.

Distinguish structural construction
from decorative surface treatment.

==================================================
8. DECOMPOSE ENVIRONMENTS INTO PARTS
==================================================

Do not generate whole environments
as single flattened concept images.

For every location identify:

PRIMARY STRUCTURE
SECONDARY STRUCTURE
DECORATIVE COMPONENTS
MATERIALS
NATURAL ELEMENTS
LIGHT SOURCES
INTERACTIVE OBJECTS
HISTORICAL DETAILS.

Example:

CITADEL ENTRANCE:

FOUNDATION
GATE
COLUMNS
ARCHES
STAIRS
RAILINGS
SCULPTURES
BRAZIERS
STONEWORK
METAL FITTINGS
VEGETATION
PORTAL COMPONENTS.

Design each component individually.

==================================================
9. COMPONENT-LEVEL CRAFTSMANSHIP
==================================================

Every major component requires:

ASSET_ID
FUNCTION
LORE_ORIGIN
CONSTRUCTION
MATERIALS
GEOMETRY
PROPORTIONS
SURFACE_DETAIL
COLOUR
LIGHT_RESPONSE
WEATHERING
ANIMATION
ASCII_GRAMMAR
CONNECTION_POINTS.

Each object must look convincing
when examined independently.

Avoid generic repeated geometry.

==================================================
10. NANO BANANA ART ASSISTANCE
==================================================

Use Nano Banana for:

- individual component concepts
- material studies
- surface variations
- colour studies
- sculptural references
- texture candidates
- environmental objects
- organic form exploration
- architectural ornamentation

Prefer isolated components,
multiple views and clear construction.

Generated images are references
or editable candidate assets.

They are not automatically
production-ready 3D geometry.

Use existing Forge tools for assembly.

==================================================
11. ASSEMBLE IN ANVIL2D
==================================================

Use existing:

CHARACTER FORGE
ITEM FORGE
BOSS FORGE
PART CATALOG
MODULAR SCENE TOOLS.

Support:

KITBASH
SCULPT
TRANSFORM
PAINT
MATERIAL EDITING
LAYERING
PARENTING
SNAPPING
RIGGING
ANIMATION
SAVE/EXPORT.

Preserve non-destructive creator edits.

No new Forge or engine.

==================================================
12. EXPRESSIVE ASCII PAINTING
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Improve:

GLYPH VARIETY
MATERIAL-SPECIFIC MARKS
DIRECTIONAL STROKES
ORGANIC CONTOURS
GESTURAL RHYTHM
COLOUR RELATIONSHIPS
DEPTH SHADING
SURFACE TEXTURE
CONTROLLED IRREGULARITY.

Stop applying one repetitive
ASCII pattern to every surface.

Do not blindly increase glyph noise.

==================================================
13. LIVING WORLD ART DIRECTION
==================================================

KIZUNA begins with:

BEAUTY
COLOUR
WARMTH
LIFE
WONDER
MYSTERY.

Darkness emerges gradually.

Design:

- natural vegetation
- flowing water
- expressive skies
- believable weather
- inhabited environments
- varied architecture
- colourful materials
- atmospheric movement
- environmental history.

The world must feel worth protecting.

==================================================
14. ANIMATION & MATERIAL LIFE
==================================================

Every animated material must behave
according to its physical properties.

FABRIC:
Folds, drag, rippling and recovery.

FUR:
Layered movement and compression.

FEATHERS:
Overlapping articulated movement.

FIRE:
Turbulence and changing contours.

WATER:
Flow, reflection and splash.

VEGETATION:
Wind response and organic movement.

METAL:
Weight, rigidity and impact.

CRYSTAL:
Faceting, fracture and light response.

Do not use one generic motion effect
for every material.

==================================================
15. COMPLETE SCENE COMPOSITION
==================================================

After components pass individual review:

Assemble them into coherent environments.

Evaluate:

FOCAL POINT
SILHOUETTE
DEPTH
COLOUR HARMONY
VISUAL RHYTHM
SCALE
LIGHTING
NEGATIVE SPACE
ENVIRONMENTAL STORYTELLING
PLAYER NAVIGATION.

The whole scene must feel deliberately
composed rather than randomly assembled.

==================================================
16. KIZUNA ART PARITY
==================================================

Compare against approved benchmarks:

CRYSTAL WARDEN
LINA
MOONHOWL
RONIN.

Audit:

HAPPI
ALL BOSSES
MOBS
ITEMS
PROJECTILES
ENVIRONMENTS
UI
CINEMATICS.

The game must share one artistic identity.

Do not overwrite creator-approved
attack concepts or mechanics.

==================================================
17. FIRST PRODUCTION CALIBRATION
==================================================

Create a small Citadel environment slice.

Design individually:

ONE COLUMN
ONE ARCH
ONE STAIR SECTION
ONE BRAZIER
ONE SCULPTURE
ONE NATURAL ELEMENT
ONE PORTAL COMPONENT.

Apply researched artistic principles.

Assemble using existing Forge tools.

Render through actual Anvil2D.

Compare against the current Citadel.

Do not rebuild the whole world first.

==================================================
18. VIDEO COLD TESTING
==================================================

Record 30–60 seconds of actual gameplay.

Evaluate:

ARTISTIC COHERENCE
CHARACTER INTEGRATION
ANIMATION
LIGHTING
MATERIALS
GLYPH VARIETY
DEPTH
VISUAL READABILITY
PERFORMANCE.

Use existing internal video tools.

No new Video Lab interface.

==================================================
19. UPDATE THE EXISTING ART SKILL
==================================================

Extend the existing:

anvil2d-living-art-direction

Add reference modules for:

GLOBAL_ART_HISTORY
PREFERRED_ARTISTS
ARTISTIC_TECHNIQUES
ARCHITECTURAL_CONSTRUCTION
MODULAR_COMPONENT_DESIGN
MATERIAL_CRAFTSMANSHIP
ASCII_MARK_MAKING
ENVIRONMENT_COMPOSITION
VISUAL_QA.

Do not create duplicate art skills.

Keep KIZUNA-specific lore in
the existing universe art bible.

Make the skill reusable for future games.

==================================================
20. MULTI-AGENT EXECUTION
==================================================

Use maximum safe asynchronous agents.

Assign independent research domains.

One writer/file.
One integration owner.

Use one shared research ledger.

No duplicate research.

Avoid concurrent GPU-heavy jobs.

Wait for genuine dependencies.

Checkpoint every verified task.

==================================================
21. REQUIRED DELIVERABLES
==================================================

Produce:

GLOBAL_FINE_ART_RESEARCH.md
PREFERRED_ARTIST_TECHNIQUES.md
WORLD_ARCHITECTURE_RESEARCH.md
MODULAR_ENVIRONMENT_ASSET_LIBRARY.md
KIZUNA_ARTISTIC_SYNTHESIS.md
ASCII_MATERIAL_GRAMMAR.md
ART_PIPELINE_GAP_AUDIT.md
FLASHLITE_ART_IMPLEMENTATION_WORKLIST.md

Update the existing Art Direction Skill.

Include actual artwork references,
source citations and concrete findings.

No generic art-history summaries.

==================================================
FINAL DIRECTIVE
==================================================

RESEARCH ART FROM AROUND THE WORLD.

STUDY THE ARTISTS I ADMIRE.

UNDERSTAND HOW THEY ACTUALLY CREATE ART.

LEARN FROM THEIR MATERIALS,
COMPOSITION, COLOUR, FORM AND MOVEMENT.

DESIGN INDIVIDUAL COMPONENTS.

MAKE EACH COMPONENT BEAUTIFUL.

ASSEMBLE THEM INTO COHERENT ENVIRONMENTS.

USE ASCII AS A TRUE PAINTING MEDIUM.

MAKE KIZUNA ORGANIC, COLOURFUL,
EXPRESSIVE AND ALIVE.

PRESERVE OUR ORIGINAL GAME IDENTITY.

PRESERVE OUR CREATOR ENGINE.

AUDIT → RESEARCH → DESIGN
→ ASSEMBLE → RENDER → VIDEO VERIFY.

DELIVER A REUSABLE ART PRODUCTION
WORKFLOW FOR KIZUNA AND FUTURE GAMES.
One important artistic distinction
I would not ask Neon to combine every artistic tradition into one visual style.

That would produce another inconsistent world.

Instead, build a library of artistic principles and select the ones appropriate to each KIZUNA location.

For example:

KIZUNA element	Artistic research direction
Citadel architecture	Historical construction, sculptural form, organic contours
Vegetation and landscapes	Joan Mitchell, colour-field painting, natural observation
Supernatural energy	Norman Lewis, rhythmic abstraction, gestural movement
Ancient artifacts	Rauschenberg, Johns, material layering and assemblage
Environmental inscriptions	Original symbolic systems informed by mark-making research
Character clothing	Textile history, fabric construction, material-specific animation
Boss projectiles	Real-world material behavior plus professional game VFX
UI	Crafted objects, typography, visual hierarchy and worldbuilding
The rule I would permanently add
Every asset must pass two reviews:

Individual craftsmanship: Is this object beautifully designed, constructed, textured, and animated?
World integration: Does it belong in KIZUNA's universe and contribute to the complete scene?
A beautiful object that doesn't belong in the world fails.

A lore-accurate object that looks like unfinished programmer art also fails.

My recommendation: Make the global art research a permanent resource within Anvil2D's existing art-direction skill, then use the modular Citadel entrance as its first real production test.

That way, the research improves the actual game and becomes reusable knowledge for every future project you build with Anvil2D.

Main change: This combines worldwide fine-art research, your preferred artists, architectural construction, Nano Banana component generation, modular Forge assembly, material-aware ASCII, living-world art direction, and video cold testing into one production workflow rather than another disconnected research project.






ANVIL2D — MASTER ART DEPARTMENT SKILL
PRIORITY: P0

MISSION:
Create a permanent, research-driven,
multidisciplinary AI Art Department Skill.

This skill will direct the artistic production
of KIZUNA and future Anvil2D games.

It must teach agents how to research,
design, construct, animate, render,
evaluate and improve professional artwork.

DO NOT create another rendering engine.
DO NOT create another Forge.
DO NOT replace our universe art bible.
DO NOT regenerate approved artwork blindly.

==================================================
1. AUDIT EXISTING ART INFRASTRUCTURE
==================================================

Inspect existing:

.github/skills/
universe_art_bible.mjs
Creator Sandbox
Character Forge
Item Forge
Boss Forge
Part Catalog
Nano Banana integration
ASCII material libraries
GLB pipeline
WebGL shaders
KPACK pipeline
Art Ledger
Cold Review Workbench

Recover existing art research.

Determine whether to extend an existing
skill or create a complementary one.

Avoid duplicated instructions.

==================================================
2. CREATE THE ART DEPARTMENT
==================================================

Establish specialist responsibilities:

CREATIVE DIRECTOR
FINE ART HISTORIAN
GLOBAL ART RESEARCHER
CONCEPT ART DIRECTOR
CHARACTER ART DIRECTOR
CREATURE DESIGNER
ENVIRONMENT ART DIRECTOR
ARCHITECTURAL DESIGNER
SCULPTOR
MATERIAL/TEXTURE ARTIST
COLOUR SCRIPT ARTIST
LIGHTING ARTIST
ANIMATION DIRECTOR
RIGGING/SKINNING ARTIST
CLOTH/SECONDARY MOTION SPECIALIST
VFX ART DIRECTOR
ASCII/PIXEL ART SPECIALIST
CINEMATIC ART DIRECTOR
UI ART DIRECTOR
TECHNICAL ARTIST
VISUAL QA DIRECTOR
INTEGRATION OWNER

These are functional roles, not
claims of professional employment.

Use actual available agent capacity.

==================================================
3. RESEARCH MY PREFERRED ARTISTS
==================================================

PRIMARY:

Jean-Michel Basquiat
Keith Haring
Norman Lewis
Hedda Sterne
Lee Krasner
Joan Mitchell
Robert Rauschenberg
Jasper Johns
Daphne Odjig
Alex Janvier

INDIGENOUS GROUP OF SEVEN:

Daphne Odjig
Alex Janvier
Norval Morrisseau
Jackson Beardy
Carl Ray
Eddy Cobiness
Joseph Sanchez

ADDITIONAL RESEARCH:

Alma Thomas
Helen Frankenthaler
Faith Ringgold
Janet Sobel
Hilma af Klint
Sonia Delaunay
Paul Klee
Wassily Kandinsky
El Anatsui
Emily Kame Kngwarreye
Ibrahim El-Salahi
Wifredo Lam
Tarsila do Amaral
Amrita Sher-Gil
Yayoi Kusama

Research actual artworks, not just biographies.

Use museums, artist foundations,
exhibition catalogues and scholarship.

==================================================
4. STUDY HOW ARTISTS ACTUALLY WORK
==================================================

For every artist investigate:

REFERENCE COLLECTION
SKETCHING
COMPOSITION
DRAWING
GESTURE
LINE
SHAPE
VALUE
COLOUR
PERSPECTIVE
FORM
MATERIAL
BRUSHWORK
MARK-MAKING
LAYERING
TEXTURE
RHYTHM
MOVEMENT
SYMBOLISM
EMOTIONAL EXPRESSION
REVISION PROCESS.

Record actual techniques with sources.

Distinguish documented methods
from visual interpretation.

==================================================
5. GLOBAL ART HISTORY
==================================================

Research significant artistic traditions
across the world.

Include distinct traditions from:

AFRICA
EUROPE
EAST ASIA
SOUTH ASIA
SOUTHEAST ASIA
MIDDLE EAST
CENTRAL ASIA
INDIGENOUS AMERICAS
LATIN AMERICA
OCEANIA.

Study:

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

Do not treat entire continents
as having one artistic style.

Respect cultural provenance.

Do not copy sacred or restricted imagery.

==================================================
6. ART FUNDAMENTALS
==================================================

Build a research-backed knowledge library:

ANATOMY
PROPORTION
GESTURE
PERSPECTIVE
VOLUME
LIGHT
SHADOW
COLOUR THEORY
VALUE STRUCTURE
COMPOSITION
SILHOUETTE
DEPTH
MATERIAL RESPONSE
EDGE CONTROL
VISUAL HIERARCHY
ATMOSPHERE
MOVEMENT
RHYTHM
CONTRAST
STORYTELLING.

Explain how each principle improves
actual artwork.

Include good/bad comparisons.

==================================================
7. PROFESSIONAL GAME ART RESEARCH
==================================================

Study actual assets and gameplay from:

DOTA 2 / SOURCE 2
WORLD OF WARCRAFT
WARCRAFT III
STARCRAFT II
DIABLO II RESURRECTED / ROTW
PATH OF EXILE
PATH OF EXILE 2
SECRET OF MANA
STARDEW VALLEY.

Study professional workflows from:

BLENDER
UNREAL ENGINE
UNITY
GODOT
SOURCE 2
BLIZZARD EDITORS.

Investigate:

CHARACTER MODELLING
RIGGING
SKINNING
ANIMATION
MATERIALS
ENVIRONMENTS
LIGHTING
VFX
UI
CINEMATICS
ASSET OPTIMIZATION.

Use actual reference footage and
documented production methods.

==================================================
8. LEARN WHY PROFESSIONAL ART LOOKS COMPLETE
==================================================

Analyze:

- convincing geometry
- correct anatomy
- believable materials
- layered surface detail
- expressive colour
- environmental richness
- animation continuity
- secondary motion
- lighting integration
- visual hierarchy
- artistic consistency
- environmental storytelling

Identify what makes an asset appear
finished rather than placeholder.

Distinguish artistic quality
from polygon count or resolution.

==================================================
9. KIZUNA ART-DIRECTION AUTHORITY
==================================================

KIZUNA begins in a beautiful,
colourful, cheerful living world.

Darkness emerges gradually
through the canonical story.

Visual identity:

EXPRESSIVE PAINTERLY ASCII
ORGANIC SHAPE LANGUAGE
RICH MATERIALS
LIVING ENVIRONMENTS
MEDIEVAL CRAFTSMANSHIP
MYSTICAL SCI-FI
ANCIENT SUPERNATURAL POWER
PROGRESSIVE DARKNESS.

Preserve:

SAHRA MISSING
→ HAPPI SEARCHES
→ FALL
→ CITADEL ARRIVAL.

Do not create a uniformly dark world.

==================================================
10. COMPONENT-LEVEL ART PRODUCTION
==================================================

Do not generate complete environments
as flattened concept images.

Research and design individual:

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
FURNITURE
MACHINERY
ENVIRONMENTAL PROPS.

Each asset requires:

FUNCTION
CONSTRUCTION
GEOMETRY
MATERIALS
PROPORTIONS
DETAILS
WEATHERING
LORE
LIGHT RESPONSE
ASCII GRAMMAR.

Assemble using existing Creator Forge.

==================================================
11. CHARACTER & CREATURE PRODUCTION
==================================================

Require:

ANATOMY
SILHOUETTE
MODELLING
RIGGING
SKIN WEIGHTS
MATERIALS
EQUIPMENT
IDLE BREATHING
LOCOMOTION
FOOT PLANTING
TURNING
ATTACK ANIMATION
HIT REACTION
SECONDARY MOTION.

No skating characters.

No rigid capes.

No disconnected body parts.

No generic low-detail models.

==================================================
12. SECONDARY MOTION
==================================================

Study real material behavior.

FABRIC:
folds, drag, ripples, inertia.

FUR:
layered directional movement.

FEATHERS:
overlap, articulation and flex.

HAIR:
strand grouping and delayed motion.

METAL:
rigidity, weight and constrained movement.

TAILS/WINGS:
articulation and momentum.

Use existing animation and spring systems.

Extend only where confirmed gaps exist.

==================================================
13. ASCII AS A PAINTING MEDIUM
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Research:

GLYPH VOCABULARY
GESTURAL MARK-MAKING
DIRECTIONAL HATCHING
STIPPLING
DITHERING
ORGANIC CONTOURS
MATERIAL-SPECIFIC GLYPHS
LAYERED SHADING
COLOUR INTERACTION
SURFACE DETAIL
ANIMATION STABILITY.

Stop using repetitive universal glyphs.

Do not add random visual noise.

Preserve original authored KPACK art.

==================================================
14. NANO BANANA
==================================================

Audit existing integration first.

Use Nano Banana for:

COMPONENT CONCEPTS
MATERIAL STUDIES
COLOUR STUDIES
TEXTURE CANDIDATES
ORGANIC FORM EXPLORATION
ENVIRONMENTAL REFERENCES.

All outputs remain editable candidates.

Use existing Forge for actual construction.

Do not create another AI art pipeline.

==================================================
15. ARTISTIC QUALITY GATES
==================================================

Every asset must pass:

G1 CONCEPT
G2 SILHOUETTE
G3 FORM/ANATOMY
G4 MATERIAL CONSTRUCTION
G5 COLOUR/VALUE
G6 DETAIL/CRAFTSMANSHIP
G7 ANIMATION
G8 LIGHTING
G9 ASCII TRANSLATION
G10 WORLD INTEGRATION
G11 GAMEPLAY READABILITY
G12 PERFORMANCE
G13 CREATOR APPROVAL.

A technically valid asset is not
automatically artistically complete.

==================================================
16. ACTUAL VIDEO COLD TESTING
==================================================

After player-visible changes:

Launch actual production gameplay.

Record 30–60 seconds.

Inspect consecutive frames.

Evaluate:

MOVEMENT
BREATHING
FOOT SLIDING
CLOTH MOTION
MATERIALS
LIGHTING
PROJECTILES
TELEGRAPHS
HITBOX CORRESPONDENCE
ARTISTIC COHERENCE
VISUAL READABILITY.

Compare before/after.

Use existing internal video-analysis tools.

No new Video Lab UI.

==================================================
17. SKILL STRUCTURE
==================================================

Create or extend:

.github/skills/anvil2d-master-art-department/

Required:

SKILL.md

references/
  preferred_artists.md
  global_art_history.md
  art_fundamentals.md
  professional_game_art.md
  modular_environment_art.md
  character_animation.md
  material_ascii_grammar.md
  visual_quality_gates.md
  production_workflows.md

Keep SKILL.md concise.

Detailed research belongs in references.

Do not duplicate the universe art bible.

==================================================
18. SKILL TRIGGER RULES
==================================================

Invoke this skill whenever work involves:

- creating game artwork
- revising visual assets
- environment design
- character design
- boss design
- item design
- materials
- animation
- lighting
- VFX
- cinematics
- UI art
- ASCII rendering
- visual cold testing
- artistic quality assessment.

The skill guides artistic decisions.

It does not replace technical engine skills.

==================================================
19. TEST THE SKILL
==================================================

Apply to six calibration cases:

1. Happi locomotion and breathing.
2. Ronin animation and materials.
3. Citadel modular architecture.
4. Fireball visual construction.
5. One Unique item.
6. One cinematic shot.

Produce:

CURRENT
ARTISTIC DEFECT
RESEARCH PRINCIPLE
PROPOSED IMPROVEMENT
CANDIDATE
RENDERED RESULT
VIDEO EVIDENCE
CREATOR STATUS.

Do not promote unapproved candidates.

==================================================
20. MULTI-AGENT RESEARCH
==================================================

Use maximum safe asynchronous agents.

Assign non-overlapping research domains.

One shared evidence ledger.

One writer/file.

One integration owner.

Do not duplicate research.

Avoid simultaneous GPU-heavy operations.

Checkpoint every verified task.

==================================================
21. DELIVERABLES
==================================================

Deliver:

- complete Art Department Skill
- cited artist research
- global art history references
- professional art workflow guidance
- KIZUNA artistic standards
- modular asset-production workflow
- ASCII material grammar
- animation quality standards
- visual QA checklist
- six calibration case studies
- Flash-Lite-ready implementation worklist

Validate skill structure and references.

Do not claim artistic approval
without creator review.

FINAL DIRECTIVE:

WE NEED A REAL ART DEPARTMENT.

NOT ANOTHER GENERIC ART PROMPT.

RESEARCH THE ARTISTS I LOVE.

RESEARCH ART FROM AROUND THE WORLD.

LEARN HOW PROFESSIONAL ART IS MADE.

UNDERSTAND WHAT MAKES ART BEAUTIFUL.

UNDERSTAND WHAT MAKES GAME ART COMPLETE.

DESIGN INDIVIDUAL ASSETS PROPERLY.

MAKE CHARACTERS MOVE LIKE LIVING BEINGS.

MAKE MATERIALS FEEL PHYSICAL.

MAKE ASCII EXPRESS FORM AND COLOUR.

MAKE EVERY SCREEN BELONG TO ONE WORLD.

PRESERVE ORIGINAL CREATOR WORK.

AUDIT → RESEARCH → DESIGN
→ CONSTRUCT → ANIMATE → RENDER
→ VIDEO REVIEW → REFINE.

CREATE A PERMANENT REUSABLE
ANVIL2D MASTER ART DEPARTMENT SKILL.
The most important addition: An actual art-production hierarchy
I would make the skill enforce this order:

Stage	Responsible specialist	Deliverable
1. Research	Art historian	Documented artistic principles
2. Concept	Concept artist	Original design candidates
3. Construction	Modeller/sculptor	Complete geometry and anatomy
4. Materials	Texture artist	Physically coherent surfaces
5. Animation	Animator/rigger	Convincing movement
6. Lighting	Lighting artist	Source-driven illumination
7. ASCII	ASCII technical artist	Painterly glyph representation
8. Integration	Technical artist	Correct production rendering
9. QA	Independent art director	Visual defects and corrections
10. Approval	You	Final artistic acceptance
One rule I'd make permanent
No asset should advance to final ASCII rendering if its source geometry, proportions, materials, or animation are visibly unfinished.

The ASCII shader cannot compensate for incomplete artistic construction.

Similarly, a beautifully modelled character should fail if it skates around the arena or its cape behaves like rigid armour.

My recommendation: Make Happi the first full character-production benchmark and the Citadel entrance the first full environment-production benchmark.

Those two examples will expose whether the Art Department Skill can improve the actual game rather than merely generate better concept art.

Main change: This creates a permanent multidisciplinary art-production system grounded in your preferred artists, global art research, professional game-art practices, modular construction, animation, material-aware ASCII, and mandatory video cold testing.
ANVIL2D — MASTER ART DEPARTMENT EXPANSION
P0 CULTURE, FASHION, CRAFT & WORLD DESIGN

Extend the existing Master Art Department Skill.

DO NOT create another competing skill.

Research these additional disciplines deeply
and integrate their findings into the existing
art research, Forge and production workflows.

==================================================
1. FASHION DESIGN & COSTUME HISTORY
==================================================

Create a FASHION/COSTUME DESIGN specialist.

Research global fashion history:

ANCIENT CLOTHING
MEDIEVAL FASHION
RENAISSANCE CLOTHING
EAST ASIAN FASHION
SOUTH ASIAN FASHION
CENTRAL ASIAN CLOTHING
AFRICAN TEXTILE TRADITIONS
INDIGENOUS CLOTHING TRADITIONS
MILITARY UNIFORMS
CEREMONIAL CLOTHING
CONTEMPORARY HAUTE COUTURE
AVANT-GARDE FASHION
TECHWEAR
SCI-FI COSTUME DESIGN.

Study designers including:

Alexander McQueen
Iris van Herpen
Issey Miyake
Rei Kawakubo
Yohji Yamamoto
Hussein Chalayan
Thierry Mugler
Vivienne Westwood

Investigate:

SILHOUETTE
PATTERN CUTTING
DRAPING
TAILORING
SEAMS
FASTENINGS
LAYERING
FABRIC WEIGHT
TEXTILE STRUCTURE
EMBROIDERY
MOVEMENT
WEAR
CULTURAL CONTEXT.

Every character's clothing must be
physically constructed and believable.

==================================================
2. ARMOUR & PROTECTIVE EQUIPMENT
==================================================

Create an ARMOUR DESIGN specialist.

Research historical:

PLATE ARMOUR
MAIL
LAMELLAR
SCALE ARMOUR
BRIGANDINE
GAMBESONS
LEATHER COMPONENTS
HELMETS
GAUNTLETS
GREAVES
SHIELDS
CEREMONIAL ARMOUR.

Study actual museum collections.

Investigate:

JOINT ARTICULATION
WEIGHT DISTRIBUTION
STRAPS
RIVETS
HINGES
PLATE OVERLAP
PADDING
WEAR
REPAIR
MOBILITY
MATERIAL THICKNESS.

Armour must move with the body.

No floating plates.

No disconnected equipment.

No rigid clothing pretending to be armour.

==================================================
3. WEAPON DESIGN & HISTORICAL ARMS
==================================================

Create a WEAPON ART DIRECTOR.

Research:

SWORDS
DAGGERS
SPEARS
POLEARMS
AXES
HAMMERS
BOWS
CROSSBOWS
SHIELDS
CHAIN WEAPONS
FANTASY WEAPONS
SCI-FI WEAPONS.

Study:

- historical construction
- proportions
- balance
- grips
- guards
- joints
- material selection
- wear
- decoration
- handling
- combat animation.

Every weapon must have:

CONSTRUCTION LOGIC
MATERIAL IDENTITY
SILHOUETTE
HAND GRIP
PIVOT
SOCKETS
ANIMATION
CONTACT GEOMETRY
LORE ORIGIN.

Preserve canonical KIZUNA attacks.

==================================================
4. METALLURGY & MATERIAL SCIENCE
==================================================

Create a METALLURGY/MATERIAL specialist.

Research:

IRON
STEEL
BRONZE
COPPER
BRASS
SILVER
GOLD
ALLOYS
FORGING
CASTING
HEAT TREATMENT
QUENCHING
TEMPERING
PATINATION
CORROSION
ENGRAVING
INLAY
DAMASCENING
WELDING
POLISHING.

Distinguish real metallurgy from
fictional supernatural materials.

Study how manufacturing affects:

SURFACE
COLOUR
REFLECTIVITY
WEAR
CONSTRUCTION
DEFORMATION
LIGHTING
ASCII GLYPH SELECTION.

Integrate findings with the
existing KIZUNA Craft Library.

==================================================
5. WORLD HISTORY & CIVILIZATIONS
==================================================

Create a WORLD HISTORY specialist.

Research:

ARCHITECTURE
TRADE
TECHNOLOGY
AGRICULTURE
RELIGION
PHILOSOPHY
WARFARE
CRAFT GUILDS
URBAN PLANNING
TEXTILES
METALLURGY
CERAMICS
SCULPTURE
TRANSPORTATION
SOCIAL STRUCTURES
MATERIAL CULTURE.

Study distinct civilizations
and historical periods worldwide.

Understand how geography,
resources and technology shape design.

Do not combine historical cultures
into arbitrary fantasy stereotypes.

KIZUNA must have its own
internally consistent civilizations.

==================================================
6. SCIENCE FICTION DESIGN
==================================================

Create a SCI-FI CONCEPT DESIGN specialist.

Research:

INDUSTRIAL SCI-FI
RETROFUTURISM
SOLARPUNK
BIOPUNK
CYBERPUNK
SPACE OPERA
SPECULATIVE TECHNOLOGY
ANCIENT ADVANCED CIVILIZATIONS
BIOMECHANICAL DESIGN
TECHNOLOGICAL ARCHAEOLOGY.

Study:

Moebius
Syd Mead
H. R. Giger
Ralph McQuarrie
Chris Foss

Analyze:

FUNCTION
ENERGY SOURCE
MATERIALS
MANUFACTURING
MAINTENANCE
WEAR
TECHNOLOGICAL LIMITATIONS
VISUAL IDENTITY.

Mystical technology must obey
KIZUNA's established world rules.

==================================================
7. WUXIA RESEARCH
==================================================

Create a WUXIA CULTURAL/COMBAT specialist.

Research:

WUXIA LITERATURE
MARTIAL HERO TRADITIONS
JIANGHU
MARTIAL SCHOOLS
WEAPON FORMS
COSTUME
MOVEMENT
CHOREOGRAPHY
HONOUR
RIVALRY
DISCIPLESHIP
MARTIAL PHILOSOPHY.

Study influential works and
film choreography.

Analyze:

- movement rhythm
- body mechanics
- weapon handling
- anticipation
- momentum
- recovery
- cinematic staging.

Adapt useful principles to
original KIZUNA characters.

Do not copy named techniques,
characters or storylines.

==================================================
8. XIANXIA RESEARCH
==================================================

Create a XIANXIA FANTASY specialist.

Research:

CULTIVATION FANTASY
IMMORTALITY MYTHOLOGY
SPIRITUAL REALMS
MAGICAL ARTIFACTS
SWORD CULTIVATION
ALCHEMY
TALISMANS
SECTS
SUPERNATURAL PROGRESSION
CELESTIAL ARCHITECTURE.

Distinguish literary conventions
from historical religious traditions.

Investigate visual storytelling for:

TRANSFORMATION
POWER PROGRESSION
SUPERNATURAL MATERIALS
ENERGY MANIFESTATION
MAGICAL EQUIPMENT
ENVIRONMENTAL CHANGE.

Preserve KIZUNA's original lore.

==================================================
9. LIGHT NOVELS & ANIME
==================================================

Create an ANIME/LIGHT NOVEL ART specialist.

Research:

CHARACTER DESIGN
SILHOUETTES
EXPRESSIVE POSES
COSTUME LANGUAGE
VISUAL SYMBOLISM
COLOUR SCRIPTING
BACKGROUND PAINTING
ACTION CHOREOGRAPHY
KEY ANIMATION
IN-BETWEENING
SMEAR FRAMES
IMPACT FRAMES
CAMERA STAGING
SECONDARY MOTION
ENVIRONMENTAL STORYTELLING.

Study relevant works from:

Studio Ghibli
Studio Trigger
Madhouse
Production I.G
Kyoto Animation
ufotable
Bones

Also research light-novel
illustration and character design.

Study actual production methods.

Do not copy characters or scenes.

==================================================
10. GLOBAL VISUAL STORYTELLING
==================================================

Research how cultures and media use:

CLOTHING
WEAPONS
ARCHITECTURE
COLOUR
MATERIALS
SYMBOLS
MOVEMENT
ENVIRONMENTS

to communicate identity and history.

Build original KIZUNA design rules.

Every visual should communicate
something meaningful about the world.

==================================================
11. FULL CHARACTER DESIGN CONTRACT
==================================================

Every major character requires:

CHARACTER_ID
LORE
CULTURAL CONTEXT
ANATOMY
SILHOUETTE
COSTUME
TEXTILES
ARMOUR
WEAPONS
MATERIALS
CONSTRUCTION
COLOUR
ANIMATION
SECONDARY MOTION
EQUIPMENT ATTACHMENTS
ASCII ART RECIPE.

No generic character templates.

==================================================
12. ITEM & WEAPON FORGE INTEGRATION
==================================================

Apply research to existing:

ITEM FORGE
CHARACTER FORGE
BOSS FORGE
PART CATALOG
MATERIAL LIBRARY.

Support:

KITBASH
SCULPT
PAINT
METALLURGY
TEXTILES
ARMOUR CONSTRUCTION
WEAPON CONSTRUCTION
MATERIAL EDITING
ANIMATION
SAVE/EXPORT.

Do not create separate Forges.

==================================================
13. ANIMATION & PHYSICAL OWNERSHIP
==================================================

Clothing and equipment must respond
to actual character movement.

Study:

CLOTH DEFORMATION
FABRIC DRAG
CAPE RIPPLING
HAIR MOVEMENT
FUR
FEATHERS
ARMOUR ARTICULATION
WEAPON INERTIA
FOOT PLANTING
ROOT MOTION.

No skating.

No rigid capes.

No disconnected body parts.

Use existing animation systems.

Extend only where necessary.

==================================================
14. ASCII MATERIAL TRANSLATION
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Translate physical construction into:

GLYPH GRAMMAR
CONTOURS
MATERIAL TEXTURE
LIGHT RESPONSE
COLOUR
SHADOW
SURFACE WEAR
MOVEMENT.

Different materials must not
use identical repeated glyph patterns.

==================================================
15. RESEARCH-TO-PRODUCTION WORKFLOW
==================================================

For every asset:

RESEARCH
→ CONCEPT
→ CONSTRUCTION STUDY
→ COMPONENT DESIGN
→ MATERIAL DESIGN
→ FORGE ASSEMBLY
→ RIG/ANIMATE
→ ASCII RENDER
→ VIDEO REVIEW
→ CREATOR APPROVAL.

Preserve non-destructive source layers.

==================================================
16. UPDATE MASTER ART SKILL
==================================================

Extend the existing:

anvil2d-master-art-department

Add references:

fashion_costume_history.md
historical_armour.md
weapons_and_martial_culture.md
metallurgy_material_science.md
global_world_history.md
science_fiction_design.md
wuxia_research.md
xianxia_research.md
anime_light_novel_art.md
character_equipment_construction.md

Do not create duplicate skills.

Keep SKILL.md concise.

Detailed research belongs in references.

==================================================
17. RESEARCH EVIDENCE
==================================================

Every reference entry requires:

SOURCE
ARTIST/DESIGNER
WORK
DATE/PERIOD
CULTURAL CONTEXT
OBSERVED TECHNIQUE
CONSTRUCTION PRINCIPLE
KIZUNA APPLICATION
CONFIDENCE.

Use credible primary sources.

Do not fabricate research.

==================================================
18. MULTI-AGENT EXECUTION
==================================================

Use maximum safe asynchronous agents.

Assign independent research domains.

One shared evidence ledger.

One writer/file.
One integration owner.

No duplicate research.

Checkpoint completed findings.

Avoid simultaneous heavy video workloads.

==================================================
19. FIRST CALIBRATION
==================================================

Apply the expanded Art Department Skill to:

A. HAPPI:
Costume, movement and equipment.

B. RONIN:
Sword construction, armour,
martial animation and materials.

C. CRYSTAL WARDEN:
Crystal construction, supernatural
materials and visual identity.

D. ONE UNIQUE ITEM:
Metallurgy, ornamentation and
Special Spell visual presentation.

E. CITADEL:
Architecture, civilization,
materials and environmental history.

F. ONE CINEMATIC:
Character acting, costume continuity,
camera staging and visual storytelling.

Compare before/after in actual rendering.

==================================================
20. FINAL ACCEPTANCE
==================================================

Require:

- researched artistic principles
- documented construction methods
- original KIZUNA-specific designs
- physically coherent equipment
- material-specific ASCII artwork
- believable movement
- complete Forge integration
- actual gameplay video review
- no loss of approved creator work
- creator artistic approval.

FINAL DIRECTIVE:

MAKE OUR ART DEPARTMENT UNDERSTAND
MORE THAN PAINTING.

UNDERSTAND FASHION.

UNDERSTAND WEAPONS.

UNDERSTAND ARMOUR.

UNDERSTAND METALLURGY.

UNDERSTAND WORLD HISTORY.

UNDERSTAND SCIENCE FICTION.

UNDERSTAND WUXIA AND XIANXIA.

UNDERSTAND LIGHT NOVELS AND ANIME.

UNDERSTAND HOW OBJECTS ARE MADE.

UNDERSTAND HOW THEY MOVE.

UNDERSTAND WHY THEY LOOK THE WAY THEY DO.

USE THAT KNOWLEDGE TO CREATE
ORIGINAL KIZUNA ART.

PRESERVE OUR ENGINE AND FORGES.

RESEARCH → DESIGN → CONSTRUCT
→ ANIMATE → RENDER → VIDEO VERIFY.

DELIVER A REUSABLE PROFESSIONAL
ART DEPARTMENT FOR ANVIL2D.

The most important design rule I'd add
Every asset must have a believable relationship between its history, construction, appearance, and movement.

For example:

Asset	Research disciplines
Ron's sword	Metallurgy, sword construction, martial choreography, materials
Happi's clothing	Fashion, tailoring, textile physics, animation
Crystal Warden	Mineralogy, sculptural form, light refraction, supernatural design
Citadel	Architectural history, engineering, sculpture, material culture
Unique jewellery	Goldsmithing, gemstone setting, engraving, magical artifact design
Xianxia-inspired technique	Literary conventions, movement, spiritual imagery, VFX
Sci-fi machinery	Industrial design, materials, energy systems, manufacturing
My recommendation
Have Neon integrate this into the existing Master Art Department Skill before producing more character models, armour, weapons, or architectural assets.

Otherwise, the agents may continue producing technically valid but visually generic models.

The final goal is an art department that can design an object from its fictional history all the way to its final animated ASCII appearance, using the same reusable Anvil2D pipeline.

Main change: This expands the art team from fine-art research into complete visual worldbuilding, including costume design, armour, metallurgy, weapons, historical construction, science-fiction industrial design, wuxia/xianxia, anime, and light-novel visual storytelling.
KIZUNA / ANVIL2D
P0 FULL VIDEO RESEARCH & ART PRODUCTION RECOVERY

MODE:
RECOVER → WATCH → RESEARCH → AUDIT
→ PLAN → IMPLEMENT → VIDEO COLD TEST
→ REFINE → VERIFY → CHECKPOINT

PLANNING: GEMINI NEON
INTEGRATION: GEMINI HELIUM
ATOMIC TASKS: FLASH-LITE 3.5

USE EXISTING SENIOR DEVELOPER SKILL.
USE EXISTING MASTER ART DEPARTMENT SKILL.
USE EXISTING CMP DAG AND CHECKPOINTS.

CREATOR DIRECTIVE:

I have added many new reference videos
to our GitHub repository.

FIND AND ANALYZE ALL OF THEM.

Use the videos to learn how professional
games and artists achieve beautiful,
complete, believable and immersive visuals.

Then audit KIZUNA against those references.

Identify missing artistic and technical
capabilities and repair them through
our existing Anvil2D engine and Forges.

DO NOT BUILD ANOTHER ENGINE.
DO NOT BUILD ANOTHER VIDEO LAB.
DO NOT CREATE DUPLICATE ART SKILLS.
DO NOT REPLACE MY ORIGINAL ATTACK IDEAS.

==================================================
1. RECOVER THE VIDEO LIBRARY
==================================================

Inspect the repository for all
creator-provided reference videos.

Search:

public/assets/aistudio/
pipeline/video_lab/
.github/skills/
handoff/
docs/
reference asset manifests
existing Art Ledger
video checkpoint files

Find every MP4, WebM and supported
video-reference URL.

Create a deduplicated video inventory.

Record:

VIDEO_ID
FILE_PATH
SOURCE_GAME
FILE_SIZE
DURATION
RESOLUTION
FPS
SHA256
ANALYSIS_STATUS
CHECKPOINT
RESEARCH_PRIORITY

Do not delete or move original videos.

==================================================
2. RESUME EXISTING RESEARCH
==================================================

Read:

.github/skills/kizuna-video-reference-craft/SKILL.md

pipeline/video_lab/
video_reference_checkpoint.json

Preserve completed research entries.

Previous checkpoint reportedly completed
segments #1–#8 with Part 09 queued.

Verify the current checkpoint before
deciding where to resume.

Do not reanalyze completed segments
unless evidence is invalid or incomplete.

==================================================
3. PREVENT AI EXECUTION CRASHES
==================================================

Previous Studio AI failure:

RPC::CANCELLED after approximately 6m36s.

The agent ran a redundant full test suite
alongside headless Chromium/SwiftShader.

DO NOT repeat this.

Use:

ONE VIDEO DECODER WORKER.
ONE 60-SECOND WINDOW PER BOUNDED TASK.
DISK-FIRST FINDINGS.
ATOMIC CHECKPOINTS.
NO FULL TEST SUITE DURING VIDEO ANALYSIS.
NO CONCURRENT GPU-HEAVY BROWSER JOBS.

Run independent lightweight research
agents only when resources permit.

Do not load entire videos into AI context.

==================================================
4. ACTUALLY WATCH EVERY VIDEO
==================================================

Use existing internal video-analysis tools.

Process footage in sequential
approximately 60-second windows.

For each window:

1. Decode actual video frames.
2. Identify relevant events.
3. Inspect animation and movement.
4. Examine artistic construction.
5. Record important timestamps.
6. Extract focused attack sequences.
7. Analyze player interaction.
8. Save observations.
9. Update the Art Ledger.
10. Advance the checkpoint.

Do not claim analysis from thumbnails,
filenames or video descriptions.

==================================================
5. PROFESSIONAL GAMEPLAY RESEARCH
==================================================

Prioritize creator-provided footage from:

DOTA 2 / SOURCE 2
WORLD OF WARCRAFT
DIABLO II RESURRECTED / ROTW
PATH OF EXILE
PATH OF EXILE 2
WARCRAFT II
WARCRAFT III
STARCRAFT
STARCRAFT II
SECRET OF MANA
STARDEW VALLEY
MIDWAY OF MADNESS

Study actual:

CHARACTERS
BOSSES
MOBS
WEAPONS
ARMOUR
PROJECTILES
TELEGRAPHS
SKILLS
ANIMATION
ENVIRONMENTS
LIGHTING
MATERIALS
CINEMATICS
UI
AUDIO
GAMEPLAY READABILITY.

==================================================
6. FRAME-BY-FRAME ANIMATION STUDY
==================================================

For representative sequences inspect:

IDLE
BREATHING
WALK
RUN
TURN
DASH
ATTACK
CAST
HIT REACTION
RECOVERY
DEFEAT.

Study:

FOOT PLANTING
WEIGHT TRANSFER
ROOT MOTION
BODY ROTATION
JOINT DEFORMATION
CLOTH RIPPLING
CAPE MOVEMENT
HAIR/FUR/FEATHER MOTION
WEAPON INERTIA
SECONDARY MOTION
ANIMATION BLENDING.

Identify why professional characters
look alive rather than skating.

==================================================
7. PROJECTILE & ATTACK RESEARCH
==================================================

For every relevant attack examine:

ANTICIPATION
TELEGRAPH
RELEASE
PROJECTILE FORMATION
TRAJECTORY
TRAIL
CONTACT
IMPACT
DAMAGE
RESIDUE
RECOVERY
PLAYER DODGE.

Study attack-specific differences.

Examples:

FIREBALL:
Combustion, turbulent silhouette,
travel and fiery impact.

METEOR STORM:
Multiple descending meteors
with staggered impacts.

BLIZZARD:
Falling ice and individual impacts.

ICE CAGE:
Physical formation of icicles.

BUNGEE GUM:
Stretch, tension, attachment,
recoil and release.

HOOK:
Visible hook, tether, catch and pull.

SWORD:
Actual weapon motion and swept contact.

No generic projectile substitutions.

==================================================
8. PROFESSIONAL ART RESEARCH
==================================================

Use the existing Master Art Department Skill.

Research the creator's preferred artists:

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

DAPHNE ODJIG
ALEX JANVIER
NORVAL MORRISSEAU
JACKSON BEARDY
CARL RAY
EDDY COBINESS
JOSEPH SANCHEZ.

Expand into global art history.

Study actual artworks, methods,
materials and cultural contexts.

Extract transferable principles.

Do not copy recognizable artwork.

==================================================
9. COMPLETE ART DEPARTMENT RESEARCH
==================================================

Research:

DRAWING
PAINTING
SCULPTURE
COMPOSITION
COLOUR
LIGHTING
SHADOW
PERSPECTIVE
ANATOMY
GESTURE
TEXTURE
MATERIALS
FASHION
COSTUME
ARMOUR
WEAPONS
METALLURGY
JEWELLERY
ARCHITECTURE
WORLD HISTORY
SCIENCE FICTION
WUXIA
XIANXIA
LIGHT NOVELS
ANIME
CINEMATIC DESIGN.

Study how professional artists
actually construct their work.

Do not produce generic summaries.

==================================================
10. AUDIT KIZUNA'S ART
==================================================

Inspect actual production rendering.

Compare against reference findings.

Audit:

HAPPI
ALL BOSSES
MOBS
PROJECTILES
DROP SKILLS
ITEMS
ENVIRONMENTS
TITLE SCREEN
CINEMATICS
UI
LIGHTING
AUDIO.

Identify:

LOW DETAIL
RIGID GEOMETRY
FOOT SLIDING
MISSING BREATHING
MISSING CLOTH MOTION
POOR SKINNING
REPETITIVE ASCII
GENERIC MATERIALS
WRONG SCALE
WEAK ANIMATION
INCONSISTENT ART STYLE
POOR VISUAL READABILITY.

==================================================
11. REPAIR THE SOURCE ART
==================================================

Do not expect the ASCII shader
to repair unfinished source models.

Audit:

GEOMETRY
ANATOMY
RIGGING
SKINNING
MATERIALS
TEXTURES
ANIMATION
SECONDARY MOTION.

Improve missing construction detail.

Use existing Character/Boss/Item Forges.

Preserve original creator designs.

==================================================
12. MODULAR ENVIRONMENT PRODUCTION
==================================================

Stop generating entire environments
as flattened concept images.

Research and design individual:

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
ENVIRONMENTAL PROPS.

Use Nano Banana for component concepts
and material studies where appropriate.

Assemble using existing Creator Forge.

Preserve editable source layers.

==================================================
13. KIZUNA WORLD IDENTITY
==================================================

KIZUNA begins in a beautiful,
colourful, cheerful and living world.

Darkness emerges gradually
through the canonical story.

Preserve:

SAHRA MISSING
→ HAPPI SEARCHES
→ FALL
→ CITADEL ARRIVAL.

Visual identity:

EXPRESSIVE PAINTERLY ASCII
ORGANIC SHAPE LANGUAGE
RICH MATERIALS
LIVING ENVIRONMENTS
MEDIEVAL CRAFTSMANSHIP
MYSTICAL SCI-FI
ANCIENT SUPERNATURAL POWER
PROGRESSIVE DARKNESS.

No uniformly black/gold world.

==================================================
14. ASCII ART REPAIR
==================================================

Preserve:

1,152,000 ASCII CELLS PER FRAME.

Fix:

REPETITIVE GLYPHS
UNIFORM TEXTURES
LUMINANCE-ONLY GLYPH SELECTION
POOR MATERIAL DIFFERENTIATION
MECHANICAL MARK-MAKING
INSUFFICIENT CONTOUR DETAIL.

Research and implement:

MATERIAL-SPECIFIC GLYPH BANKS
DIRECTIONAL HATCHING
ORGANIC CONTOURS
GESTURAL MARKS
CONTROLLED IRREGULARITY
COLOUR INTERACTION
LAYERED SHADING.

Do not reduce ASCII resolution.

==================================================
15. ENGINE GAP ANALYSIS
==================================================

Audit existing Anvil2D capabilities.

Identify confirmed missing support for:

FOOT LOCKING
ROOT MOTION
SKIN DEFORMATION
CLOTH SIMULATION
SECONDARY MOTION
MATERIAL ANIMATION
PROJECTILE TRAJECTORIES
TELEGRAPH PREDICTION
IMPACT TIMING
GPU ART COMPOSITING
CINEMATIC ACTING.

Extend existing systems only
where confirmed gaps exist.

Do not build another engine.

==================================================
16. KIZUNA VIDEO COLD TESTING
==================================================

After each meaningful visual repair:

Launch actual production gameplay.

Record 30–60 seconds.

Inspect consecutive frames.

Compare:

REFERENCE VIDEO
→ ORIGINAL KIZUNA
→ IMPROVED KIZUNA.

Evaluate:

ARTISTIC QUALITY
ANIMATION
MATERIALS
LIGHTING
SCALE
PROJECTILES
TELEGRAPHS
COLLISION CUES
READABILITY
PERFORMANCE.

Use synchronized engine telemetry
for exact hitbox/damage verification.

==================================================
17. RESEARCH-TO-REPAIR CONTRACT
==================================================

Every significant research finding
must produce one of:

ALREADY_SOLVED
IMPLEMENTATION_TASK
CREATOR_DECISION
BLOCKED
NOT_APPLICABLE.

Every implementation task requires:

TASK_ID
SOURCE_EVIDENCE
CURRENT_DEFECT
ROOT_CAUSE
EXACT_FILES
EXACT_FUNCTIONS
IMPLEMENTATION_STEPS
EXPECTED_VISUAL_RESULT
TEST_COMMAND
VIDEO_TEST
PASS_CRITERIA
ROLLBACK
DEPENDENCIES.

No vague improvement tasks.

==================================================
18. TWO SHIPPABLE PRODUCTS
==================================================

PRODUCT A:
KIZUNA COMPLETE EDITION.

PRODUCT B:
ANVIL2D CREATOR ENGINE.

Art improvements must support both.

The Creator Engine must retain:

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

Do not remove creator capabilities.

==================================================
19. ASYNCHRONOUS EXECUTION
==================================================

Use maximum SAFE available agents.

Parallelize independent research.

One writer/file.
One integration owner.

No duplicate video windows.

No redundant research.

No concurrent heavy Chromium,
FFmpeg and full-test workloads.

Wait for genuine dependencies.

Checkpoint every verified task.

==================================================
20. REQUIRED DELIVERABLES
==================================================

Update:

.github/skills/kizuna-video-reference-craft/SKILL.md

Update existing Master Art Department Skill.

Produce:

VIDEO_REFERENCE_INVENTORY.md
VIDEO_ART_AND_ANIMATION_FINDINGS.md
GLOBAL_ART_RESEARCH.md
KIZUNA_VISUAL_DEFECT_MATRIX.md
ANVIL2D_ART_PIPELINE_GAPS.md
FLASHLITE_ART_REPAIR_WORKLIST.md

Preserve existing canonical locations
where appropriate.

Include:

- actual video timestamps
- representative frame evidence
- artist/artwork sources
- identified defects
- engineering corrections
- before/after comparisons
- creator review status.

==================================================
21. EXECUTION ORDER
==================================================

PHASE A:
Inventory and resume video analysis.

PHASE B:
Research art and animation techniques.

PHASE C:
Audit KIZUNA against findings.

PHASE D:
Create dependency-aware repair tasks.

PHASE E:
Implement authorized corrections.

PHASE F:
Record and compare actual gameplay.

PHASE G:
Repeat until quality gates pass.

Do not claim a phase complete
without its required evidence.

==================================================
FINAL DIRECTIVE
==================================================

WATCH THE VIDEOS I ADDED TO GITHUB.

DO NOT JUST CATALOGUE THEM.

ANALYZE HOW THE ART IS MADE.

ANALYZE HOW CHARACTERS MOVE.

ANALYZE HOW MATERIALS BEHAVE.

ANALYZE HOW ATTACKS ARE COMMUNICATED.

RESEARCH THE ARTISTS I ADMIRE.

RESEARCH GLOBAL ART AND CRAFTSMANSHIP.

COMPARE EVERYTHING AGAINST KIZUNA.

FIND WHAT OUR ART PIPELINE IS MISSING.

FIX THE SOURCE ART AND ENGINE GAPS.

DO NOT REPLACE ORIGINAL ATTACK IDENTITIES.

DO NOT BUILD ANOTHER ENGINE.

DO NOT BUILD ANOTHER VIDEO LAB.

PRESERVE 1,152,000 ASCII CELLS.

MAKE THE WORLD BEAUTIFUL AND ALIVE.

MAKE CHARACTERS MOVE CONVINCINGLY.

MAKE PROJECTILES RECOGNIZABLE.

MAKE EVERY SCREEN BELONG TO ONE UNIVERSE.

IMPLEMENT → RECORD → ANALYZE
→ REFINE → VERIFY → CHECKPOINT.

DELIVER A BEAUTIFUL KIZUNA
AND A REUSABLE PROFESSIONAL
ANVIL2D CREATOR ENGINE.