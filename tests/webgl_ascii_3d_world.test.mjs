import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ASCII_LUMINANCE_RAMP,
  ASCII_EDGE_GLYPHS,
  ASCII_ATLAS_GLYPHS,
  ASCII_POST_FRAGMENT_SHADER,
  detectSoftwareWebGl,
  createWebglAsciiRenderer,
} from '../src/shared/webgl_ascii_shader.mjs';
import {
  renderTitleCathedral3D,
  renderArenaBiome3D,
  getThreeWorldDiagnostics,
} from '../src/shared/three_world_scenes.mjs';
import { BAKE_PITCH_DEG, FLOOR_SQUASH, HEIGHT_SCALE } from '../src/shared/projection_38deg.mjs';

test('1. WebGL2 GLSL ASCII shader exposes crisp ramp, directional Sobel edges, and safe Node fallback', () => {
  assert.equal(ASCII_LUMINANCE_RAMP, '  ·:;+=#▓');
  assert.equal(ASCII_EDGE_GLYPHS, '|/\\-_');
  assert.equal(ASCII_ATLAS_GLYPHS.length, 14);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /sampleDepthNorm/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /sampleLuma/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /uShadowFloorColor/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /uEdgeThreshold/);
  assert.equal(detectSoftwareWebGl(null), false);

  const renderer = createWebglAsciiRenderer({ width: 640, height: 360 });
  assert.equal(renderer.supported, false);
  assert.equal(renderer.render({}, {}), null);
  renderer.setSize(800, 600);
  renderer.dispose();

  const src = fs.readFileSync('src/shared/webgl_ascii_shader.mjs', 'utf8');
  assert.match(src, /THREE\.NearestFilter/);
  assert.match(src, /THREE\.PCFShadowMap/);
  assert.match(src, /THREE\.ACESFilmicToneMapping/);
  assert.match(src, /#030408/);
});

test('2. Three.js 3D world scenes preserve exact 38-deg projection parity and Node fallback', () => {
  const diag = getThreeWorldDiagnostics();
  assert.equal(diag.bakePitchDeg, BAKE_PITCH_DEG);
  assert.equal(diag.floorSquash, FLOOR_SQUASH);
  assert.equal(diag.heightScale, HEIGHT_SCALE);
  assert.equal(diag.webglSupported, false);
  assert.equal(renderTitleCathedral3D(null, 1280, 720), false);
  assert.equal(renderArenaBiome3D(null, { viewW: 1280, viewH: 760 }), false);

  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');
  assert.match(worldSrc, /THREE\.FogExp2/);
  assert.match(worldSrc, /THREE\.PerspectiveCamera/);
  assert.match(worldSrc, /THREE\.OrthographicCamera/);
  assert.match(worldSrc, /buildFlyingButtress/);
  assert.match(worldSrc, /LatheGeometry/);
  assert.match(worldSrc, /InstancedMesh/);
  assert.match(worldSrc, /obsidian_courtyard/);
  assert.match(worldSrc, /amber_catacombs/);
  assert.match(worldSrc, /sunken_foundry/);
  assert.match(worldSrc, /briar_abyss/);
  assert.match(worldSrc, /astral_sanctum/);
});

test('3. Title, Arena, Cinematics, and Sandbox wire 3D WebGL ASCII world cleanly without filter/shadowBlur', () => {
  const titleSrc = fs.readFileSync('src/game/title_citadel_scene.mjs', 'utf8');
  const arenaSrc = fs.readFileSync('src/game/arena_renderer.mjs', 'utf8');
  const cinSrc = fs.readFileSync('src/game/cinematics_tutorial.mjs', 'utf8');
  const shaderSrc = fs.readFileSync('src/shared/webgl_ascii_shader.mjs', 'utf8');
  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');

  assert.match(titleSrc, /renderTitleCathedral3D/);
  assert.match(arenaSrc, /renderArenaBiome3D/);
  assert.match(cinSrc, /renderCinematicShot3D|renderCitadelSceneCanvas/);

  for (const s of [shaderSrc, worldSrc, titleSrc]) {
    assert.equal(/\.filter\s*=/.test(s), false, 'ctx.filter forbidden');
    assert.equal(/\.shadowBlur\s*=/.test(s), false, 'ctx.shadowBlur forbidden');
  }

  // Targeted check on KIZUNA_CREATOR_SANDBOX.html and KIZUNA_CHARACTER_FORGE.html
  const sandboxSrc = fs.readFileSync('KIZUNA_CREATOR_SANDBOX.html', 'utf8');
  assert.match(sandboxSrc, /__KIZUNA_RENDER_ARENA_3D__/);
  assert.match(sandboxSrc, /renderArenaBiome3D/);
  const forgeSrc = fs.readFileSync('KIZUNA_CHARACTER_FORGE.html', 'utf8');
  assert.match(forgeSrc, /renderArenaBiome3D/);
});

test('4. Unified GLSL fire plumes, stone chroma harmony, 3D Hub altars, and 3-point rim fill', () => {
  const shaderSrc = fs.readFileSync('src/shared/webgl_ascii_shader.mjs', 'utf8');
  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');
  const rigSrc = fs.readFileSync('src/game/hero_avatar_rig.mjs', 'utf8');
  const arenaSrc = fs.readFileSync('src/game/arena_renderer.mjs', 'utf8');
  const titleSrc = fs.readFileSync('src/game/title_citadel_scene.mjs', 'utf8');

  assert.match(shaderSrc, /export function createProceduralFireMaterial/);
  assert.match(shaderSrc, /fireFbm/);
  assert.match(shaderSrc, /vec3 balancedColor = centerColor/);
  assert.match(shaderSrc, /tMatAux/);
  assert.match(shaderSrc, /tMaterialLut/);
  assert.match(worldSrc, /buildFirePlumeCluster/);
  assert.match(worldSrc, /buildHubShrineAltar/);
  assert.match(worldSrc, /obsFireMats/);
  assert.match(worldSrc, /hubShrineMeshes/);
  assert.match(rigSrc, /export function drawActorRimAndFillLight/);
  assert.match(rigSrc, /drawActorRimAndFillLight\(ctx, feetX, feetY/);
  assert.match(titleSrc, /drawActorRimAndFillLight/);
  assert.match(arenaSrc, /if \(used3dArena\) continue;/);
  assert.match(arenaSrc, /_arena3dOptsScratch\.isHub/);
  assert.match(arenaSrc, /_arena3dOptsScratch\.shrines/);
  assert.equal(/\.filter\s*=|\.shadowBlur\s*=/.test(rigSrc.slice(rigSrc.indexOf('export function drawActorRimAndFillLight'), rigSrc.indexOf('export function renderHeroPortraitWithAppearance'))), false);
});

test('5. Pure src/engine/ boundary stays zero-Three.js and game-agnostic', () => {
  for (const f of fs.readdirSync('src/engine')) {
    if (!f.endsWith('.mjs')) continue;
    const content = fs.readFileSync(`src/engine/${f}`, 'utf8');
    assert.equal(/webgl_ascii_shader|three_world_scenes|from\s+['"]three['"]/.test(content), false, `${f} must not import Three.js world modules`);
  }
});

test('6. ACES 1.15, procedural PBR maps, zero radial sine Moire, solid stone ASCII floor, and KeyP debugger', () => {
  const shaderSrc = fs.readFileSync('src/shared/webgl_ascii_shader.mjs', 'utf8');
  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');
  const gameHtml = fs.readFileSync('KIZUNA.html', 'utf8');

  assert.match(shaderSrc, /toneMappingExposure\s*=\s*Number\(opts\.exposure\)\s*\|\|\s*1\.15/);
  assert.match(shaderSrc, /isDeepVoid/);
  assert.match(shaderSrc, /createProceduralPbrMaps/);
  assert.match(worldSrc, /makePbrMaterial\('stone_brick'/);
  assert.match(worldSrc, /makePbrMaterial\('cracked_basalt'/);
  assert.match(worldSrc, /makePbrMaterial\('carved_marble'/);
  assert.match(worldSrc, /makePbrMaterial\('weathered_iron'/);
  assert.match(worldSrc, /makePbrMaterial\('wood'/);
  assert.match(worldSrc, /LIGHT_ARCHETYPES/);
  assert.match(worldSrc, /__KIZUNA_SET_SHADER_PASS__/);
  assert.equal(/sin\(d\s*\*\s*18\.0/.test(worldSrc), false, 'No radial sin(d * 18.0) Moire ripple');
  assert.equal(/sin\(dist\s*\*\s*16\.0/.test(worldSrc), false, 'No radial sin(dist * 16.0) Moire portal');
  assert.match(gameHtml, /__KIZUNA_CYCLE_SHADER_PASS__/);
});

test('7. Shader 2x2 box sampling, chiaroscuro floor, Storm/Crystalwarden recipes, and zero dual 2D overdraw', () => {
  const shaderSrc = fs.readFileSync('src/shared/webgl_ascii_shader.mjs', 'utf8');
  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');
  const arenaSrc = fs.readFileSync('src/game/arena_renderer.mjs', 'utf8');
  const kitSrc = fs.readFileSync('src/shared/kizuna_modular_part_kit.mjs', 'utf8');
  const gameHtml = fs.readFileSync('KIZUNA.html', 'utf8');

  // Shader 2x2 sub-cell box sampling + lower chiaroscuro floor
  assert.match(shaderSrc, /c00[\s\S]*c11/);
  assert.match(shaderSrc, /vec3\(0\.018,\s*0\.025,\s*0\.042\)|uShadowFloorColor/);
  assert.match(worldSrc, /ambientFloor:\s*0\.(06|13|14)/);
  assert.match(worldSrc, /ambientFloor:\s*0\.13/);

  // Storm & Crystalwarden forge recipes & precedence before generic warden
  assert.match(kitSrc, /forge_storm_sovereign/);
  assert.match(kitSrc, /forge_crystalwarden_golem/);
  const stormIdx = worldSrc.indexOf("k.includes('storm')");
  const crystalIdx = worldSrc.indexOf("k.includes('crystalwarden')");
  const wardenIdx = worldSrc.indexOf("k.includes('warden')");
  assert.ok(stormIdx > 0 && crystalIdx > 0 && wardenIdx > crystalIdx);

  // Arena pools wiring & 2D overdraw suppression
  assert.match(arenaSrc, /state\.pools\?\.projectiles\s*\|\|\s*state\.projectiles/);
  assert.match(arenaSrc, /state\.pools\?\.hitboxes\s*\|\|\s*state\.hitboxes/);
  assert.match(arenaSrc, /Layer 7[^\n]*\n\s*if \(!use3dActors\) \{/);
  assert.match(worldSrc, /renderHeroPortrait3D/);
  assert.match(worldSrc, /MAX_TITLE_EMBERS/);
  assert.match(gameHtml, /renderHeroPortrait3D/);
});

test('8. Pure engine exports SoA/TransformGraph/TagEffectTree/ModifierPool and combat_engine/LAN wire deterministic engine primitives', () => {
  const engineSrc = fs.readFileSync('src/engine/index.mjs', 'utf8');
  const combatSrc = fs.readFileSync('src/game/combat_engine.mjs', 'utf8');
  const lanSrc = fs.readFileSync('src/game/lan_multiplayer_server.mjs', 'utf8');

  assert.match(engineSrc, /createSoaProjectilePool/);
  assert.match(engineSrc, /createSoaParticlePool/);
  assert.match(engineSrc, /createTransformGraph/);
  assert.match(engineSrc, /updateWorldTransforms/);
  assert.match(engineSrc, /computeTaggedAbilityStats/);
  assert.match(engineSrc, /executeEffectNode/);

  assert.match(combatSrc, /createModifierPool/);
  assert.match(combatSrc, /stepModifierPool/);
  assert.match(combatSrc, /createEffectRuntime/);
  assert.match(lanSrc, /computeDeltaSnapshot/);
  assert.match(lanSrc, /evaluateUniversal25DContact/);
  assert.match(lanSrc, /sweptProjectileHitsCircle/);
});

test('9. Ansenjeo 1.1M+ micro-ASCII grid density at 1080p, 2x2 glyph supersampling, 0.72 under-fill, 2.8 directional light, and heroic entity scales', async () => {
  const { computeMicroAsciiGrid, TARGET_MICRO_ASCII_CELLS } = await import('../src/shared/webgl_ascii_shader.mjs');
  const shaderSrc = fs.readFileSync('src/shared/webgl_ascii_shader.mjs', 'utf8');
  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');

  assert.ok(TARGET_MICRO_ASCII_CELLS >= 1100000);
  const grid1080 = computeMicroAsciiGrid(1920, 1080);
  assert.ok(grid1080.totalCells >= 1100000, `Expected >= 1,100,000 micro-samples at 1080p, got ${grid1080.totalCells}`);
  assert.ok(grid1080.cols >= 240 && grid1080.rows >= 110 && grid1080.pixelsPerCellX >= 4 && grid1080.pixelsPerCellY >= 6);
  const diag1080 = createWebglAsciiRenderer({ width: 1920, height: 1080 }).getDiagnostics();
  assert.ok(diag1080.totalCells >= 1100000);

  assert.match(shaderSrc, /sampleGlyphMask/);
  assert.match(shaderSrc, /mix\(bgCol,\s*fgCol,\s*glyphBlend\)/);
  assert.match(shaderSrc, /isSoftwareGl\s*\?\s*1024\s*:\s*2048/);

  assert.match(worldSrc, /targetCells:\s*1152000/);
  assert.match(worldSrc, /HemisphereLight\(0x6e85ad,\s*0x242b3a,\s*1\.15\)/);
  assert.match(worldSrc, /DirectionalLight\(0xfff2d6,\s*2\.8\)/);
  assert.match(worldSrc, /resolveUnified3dEntityScale\('hero'/);
  assert.match(worldSrc, /resolveUnified3dEntityScale\('boss'/);
});

test('10. Unified Studio PBR, >= 1.15M micro-samples + legible 6x8 glyphs on viewports, Xianxia historical architecture, 10 sculpted 3D projectiles, and Forge showcases', async () => {
  const { computeMicroAsciiGrid } = await import('../src/shared/webgl_ascii_shader.mjs');
  const { REALM_ARCHITECTURAL_LORE, getRealmArchitecturalLore } = await import('../src/game/dacerd_story.mjs');
  const shaderSrc = fs.readFileSync('src/shared/webgl_ascii_shader.mjs', 'utf8');
  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');
  const arenaSrc = fs.readFileSync('src/game/arena_renderer.mjs', 'utf8');
  const forgeSrc = fs.readFileSync('KIZUNA_CHARACTER_FORGE.html', 'utf8');

  // Every main viewport guarantees >= 1,152,000 framebuffer micro-samples AND legible physical glyph cells (>= 5.5 x 7.5 px)
  for (const [w, h] of [[1920, 1080], [1440, 900], [1280, 760], [720, 420]]) {
    const g = computeMicroAsciiGrid(w, h, { dpr: 1 });
    assert.ok(g.totalCells >= 1152000, `Expected >= 1,152,000 micro-samples at ${w}x${h}, got ${g.totalCells}`);
    const minCellX = w >= 1280 ? 4 : 5.5;
    const minCellY = w >= 1280 ? 6 : 7.5;
    assert.ok(g.pixelsPerCellX >= minCellX && g.pixelsPerCellY >= minCellY, `Expected legible glyph cell >= ${minCellX}x${minCellY}px at ${w}x${h}, got ${g.pixelsPerCellX}x${g.pixelsPerCellY}`);
  }

  assert.match(shaderSrc, /export function applyUnifiedStudioEnvironment/);
  assert.match(worldSrc, /function buildDougongPagodaPillar/);
  assert.match(worldSrc, /function buildXianxiaPaifangGate/);
  assert.match(worldSrc, /function buildFloatingSwordPeak/);
  assert.match(worldSrc, /function buildBiomeArchitecturalLandmarks/);
  assert.match(worldSrc, /function buildSculptedProjectileSlot/);
  assert.match(worldSrc, /function resolveProjectileRigKey/);
  assert.match(worldSrc, /export function renderItemArtifact3D/);
  assert.match(worldSrc, /export function renderPartPreview3D/);
  assert.match(worldSrc, /MAX_ARENA_EMBERS/);
  assert.match(arenaSrc, /slot\.weaponType\s*=\s*pr\.weaponType/);
  assert.match(forgeSrc, /createWebglAsciiRenderer/);
  assert.match(forgeSrc, /renderItemArtifact3D/);
  assert.match(forgeSrc, /renderPartPreview3D/);
  assert.equal(Object.keys(REALM_ARCHITECTURAL_LORE).length, 15);
  assert.match(getRealmArchitecturalLore('obsidian_courtyard').sectTitle, /Azure-Cloud/i);
});

test('11. Universal Art Bible, 5 Nano Banana biome textures on disk, soft-vs-sharp shader, anatomical animated mobs, and hero run stride', async () => {
  const { UNIVERSE_BIOME_BIBLE, UNIVERSAL_ART_LAWS, CULTURAL_RELIC_LORE_PREFIXES, composeNanoBananaPrompt } = await import('../src/shared/universe_art_bible.mjs');
  const shaderSrc = fs.readFileSync('src/shared/webgl_ascii_shader.mjs', 'utf8');
  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');
  const kitSrc = fs.readFileSync('src/shared/kizuna_modular_part_kit.mjs', 'utf8');

  assert.ok(UNIVERSAL_ART_LAWS.minAsciiCellsPerScreen >= 1100000);
  assert.ok(CULTURAL_RELIC_LORE_PREFIXES.length >= 6);
  assert.match(composeNanoBananaPrompt({ kind: 'item_relic', biomeId: 'sunken_foundry', subject: 'Coricancha Greatsword' }), /Coricancha/i);

  const biomeIds = ['obsidian_courtyard', 'amber_catacombs', 'sunken_foundry', 'briar_abyss', 'astral_sanctum'];
  for (const id of biomeIds) {
    const entry = UNIVERSE_BIOME_BIBLE[id];
    assert.ok(entry, `Missing biome bible entry for ${id}`);
    assert.ok(entry.nanoBananaTextureUrl.startsWith('/src/assets/images/biome_'), `Expected Nano Banana texture URL for ${id}`);
    const diskPath = entry.nanoBananaTextureUrl.replace(/^\//, '');
    assert.ok(fs.existsSync(diskPath), `Expected Nano Banana texture file on disk: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 10000, `Expected real painted image > 10KB at ${diskPath}`);
  }

  // Soft-vs-sharp focal edge control & 4-tier dark-ink silhouette hierarchy in GLSL shader
  assert.match(shaderSrc, /focalSharpness/);
  assert.match(shaderSrc, /isPrimarySilhouette|isSilhouetteJump/);

  // Anatomical animated mobs + contact shadows + Great Zimbabwe/Lalibela/Coricancha/Intihuatana landmarks + Nano Banana loader
  assert.match(worldSrc, /function getBiomePaintedAlbedoTexture/);
  assert.match(worldSrc, /flagMesh\.visible\s*=\s*false/);
  assert.match(worldSrc, /conicalTower/);
  assert.match(worldSrc, /intiGnomon/);
  assert.match(worldSrc, /brWeaponGrp/);
  assert.match(worldSrc, /swWingLPiv/);
  assert.match(worldSrc, /fistShockRing/);

  // Athletic hero run stride pose in modular kit
  assert.match(kitSrc, /poseId === 'run' \|\| poseId === 'walk'/);
});

test('12. FL-03 adaptive 1-tap/2x2 focal glyph lookup, DPR cap, and WebGL context-loss recovery', () => {
  const shaderSrc = fs.readFileSync('src/shared/webgl_ascii_shader.mjs', 'utf8');
  assert.match(shaderSrc, /focalWeight\s*<\s*0\.32/);
  assert.match(shaderSrc, /\(m00 \+ m10 \+ m01 \+ m11\) \* 0\.25/);
  assert.match(shaderSrc, /mix\(mCenter,\s*crispBox/);
  assert.match(shaderSrc, /webglcontextlost/);
  assert.match(shaderSrc, /webglcontextrestored/);
  assert.match(shaderSrc, /removeEventListener\?\.\('webglcontextlost'/);
  assert.match(shaderSrc, /removeEventListener\?\.\('webglcontextrestored'/);
  assert.match(shaderSrc, /if\s*\(disposed\s*\|\|\s*contextLost\s*\|\|\s*!scene\s*\|\|\s*!camera\)\s*return null/);
  assert.match(shaderSrc, /contextLost,/);
  assert.match(shaderSrc, /Math\.min\(window\.devicePixelRatio\s*\|\|\s*1,\s*1\.5\)/);
});
