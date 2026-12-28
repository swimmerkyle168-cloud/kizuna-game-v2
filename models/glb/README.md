# KIZUNA — Drop-In `.GLB` & Custom PBR Texture Library

Drop external sculpted 3D meshes (`.glb`) and seamless PBR textures (`.png`, `.jpg`, `.jpeg`, `.webp`) directly into these folders—or drag & drop them inside **Creator Sandbox (`📦 .GLB & PBR`)** or **Character Forge (`Import .GLB`)**.

## Folder Layout
- `models/glb/characters/` — Sculpted playable hero `.glb` rigs (auto-anchored at `min.y === 0`)
- `models/glb/bosses/` — Sculpted boss `.glb` meshes & rigged creatures
- `models/glb/props/` — Gothic cathedral pillars, altars, braziers, gates, and terrain props
- `models/glb/textures/` — Seamless PBR Diffuse / Normal / Roughness / AO images (`512x512` or `1024x1024`)

## Prompt Templates (Google AI Studio / Nano Banana Pro)
- **Character / Boss A-Pose Sculpt:**
  `Dark-fantasy grimdark RPG warrior / boss concept, full-body front A-pose, crisp sculpted silhouette, weathered dark-slate steel armor, leather straps, rune-etched brass trim, high-contrast directional chiaroscuro lighting, neutral flat #1a1e28 studio backdrop, no ground shadows, no text, clean geometry ready for 3D image-to-mesh GLB conversion.`
- **Gothic Prop Sculpt:**
  `Diablo II style dark-fantasy cathedral architectural prop (fluted obsidian pillar / iron fire brazier / stone shrine altar), isolated three-quarter isometric angle, clean beveled stonework, carved gothic arches and ironwork, flat neutral slate backdrop, zero text, crisp material separation ready for GLB mesh generation.`
- **Seamless Stone / Metal PBR Texture:**
  `Seamless tileable top-down flat-lit PBR albedo texture of weathered dark-fantasy gothic cathedral flagstones, beveled ashlar slate stone blocks with thin recessed mortar seams and subtle moss crevices, completely even orthographic top-down lighting with zero cast shadows, 1024x1024 seamless texture.`
