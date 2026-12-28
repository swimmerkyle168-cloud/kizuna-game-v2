import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

import {
  OPENING_SHOT_PALETTE_PROGRESSION,
  CINEMATIC_CRAFT_PRINCIPLES,
  OPENING_4_BEATS,
  OPENING_TOTAL_FRAMES,
  renderDirectedCinematicFrame,
  createTriggerLedger,
  hasTriggerPlayed,
  markTriggerPlayed,
} from '../src/game/cinematics_tutorial.mjs';
import {
  UNIVERSE_MATERIAL_CATALOG,
  MATERIAL_LIBRARY_23,
  MATERIAL_LIBRARY_23_CODES,
  getMaterial23,
} from '../src/shared/universe_art_bible.mjs';
import {
  ASCII_MATERIAL_BREATH_PROFILES,
  MATERIAL_23_SHADER_PROFILES,
  resolveMaterial23ShaderProfile,
  sampleMaterial23AsciiCell,
} from '../src/shared/ascii_material_shaders.mjs';
import {
  MATERIAL_23_ANIMATION_BINDINGS,
  resolveMaterial23AnimationResponse,
} from '../src/game/universal_animation_controller.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';
import { KIZUNA_ITEM_LORE_233 } from '../src/shared/kizuna_item_lore_233.mjs';
import {
  CANON_APPROVAL_BOUNDARY,
  CIVILIZATIONS_AND_FACTIONS_PROPOSALS,
  HISTORICAL_EVENTS_TIMELINE_PROPOSALS,
  ANCIENT_TECH_AND_MAGIC_SYSTEMS_PROPOSALS,
  BOSS_HISTORIES_30_PROPOSALS,
  WORLD_EASTER_EGGS_PROPOSALS,
} from '../src/shared/kizuna_worldbuilding_proposals.mjs';

const REQUIRED_23_MATERIALS = [
  'STONE', 'MARBLE', 'GRANITE', 'LIMESTONE', 'WOOD',
  'BRONZE', 'COPPER', 'IRON', 'STEEL', 'GOLD', 'SILVER',
  'CERAMIC', 'GLASS', 'CRYSTAL',
  'LEATHER', 'FABRIC', 'FUR', 'FEATHERS', 'BONE',
  'WATER', 'FIRE', 'ICE', 'ARCANE',
];

const APPROVED_BOSS_BASELINES = JSON.parse(
  fs.readFileSync('pipeline/approved_boss_baselines.json', 'utf8')
);

function createRecordingCanvasCtx() {
  const fills = [];
  const texts = [];
  const gradientStops = [];
  const makeGrad = () => ({
    addColorStop(offset, color) { gradientStops.push({ offset, color }); },
  });
  let _fillStyle = '#000';
  const ctx = {
    get fillStyle() { return _fillStyle; },
    set fillStyle(v) { _fillStyle = v; if (typeof v === 'string') fills.push(v); },
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '12px monospace',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowBlur: 0,
    shadowColor: 'transparent',
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    arc() {},
    ellipse() {},
    rect() {},
    clip() {},
    fill() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    drawImage() {},
    translate() {},
    rotate() {},
    scale() {},
    setLineDash() {},
    fillText(t, x, y) { texts.push({ t: String(t), x, y }); },
    measureText(t) { return { width: String(t).length * 7 }; },
    createLinearGradient: makeGrad,
    createRadialGradient: makeGrad,
  };
  return { ctx, fills, texts, gradientStops };
}

test('Wave 3.1: Opening cinematic establishes sunlit-to-dread luminance arc & honest footage disclosure', () => {
  assert.equal(OPENING_4_BEATS.length, 4);
  assert.equal(OPENING_TOTAL_FRAMES, 840);
  assert.equal(OPENING_SHOT_PALETTE_PROGRESSION.length, 4);

  const lumas = OPENING_SHOT_PALETTE_PROGRESSION.map((s) => s.targetLuminance);
  assert.ok(lumas[0] >= 0.60, `Shot 1 must start bright sunlit (>=0.60 luma), got ${lumas[0]}`);
  assert.ok(lumas[0] > lumas[1] && lumas[1] > lumas[2] && lumas[2] > lumas[3],
    `Palette progression must descend monotonically sunlit -> dread: ${lumas.join(' -> ')}`);

  // Honest footage boundary: D2 (2000), WC3, SC2 explicitly NOT_MOUNTED_ON_DISK
  const notMountedStr = JSON.stringify(CINEMATIC_CRAFT_PRINCIPLES.notMountedDocumentedAnalysis || []);
  assert.ok(notMountedStr.includes('NOT_MOUNTED_ON_DISK'), 'Must explicitly mark unmounted classics as NOT_MOUNTED_ON_DISK');
  assert.ok(notMountedStr.includes('Warcraft III') && notMountedStr.includes('StarCraft II'));
  assert.ok(Array.isArray(CINEMATIC_CRAFT_PRINCIPLES.mountedFootageSources) && CINEMATIC_CRAFT_PRINCIPLES.mountedFootageSources.length >= 1);

  // Render Shot 1 at two timestamps and verify sunlit sky stops & live animation delta
  const recA = createRecordingCanvasCtx();
  const recB = createRecordingCanvasCtx();
  renderDirectedCinematicFrame(recA.ctx, 960, 540, null, OPENING_4_BEATS[0], 0.15, 0);
  renderDirectedCinematicFrame(recB.ctx, 960, 540, null, OPENING_4_BEATS[0], 0.65, 90);

  const skyColors = [...recA.fills, ...recA.gradientStops.map((s) => s.color)].map((c) => String(c).toLowerCase());
  assert.ok(skyColors.includes('#4a90c8') || skyColors.includes('#ffe6b8'),
    `Shot 1 must paint warm sunlit morning terrace sky bands; got sample: ${skyColors.slice(0, 8).join(', ')}`);
  assert.ok(!recA.fills.includes('#060a13'), 'Shot 1 must NOT open with midnight #060a13 fill');
  assert.ok(recA.texts.length > 0 && recB.texts.length > 0, 'Shot 1 must draw living ASCII details');

  // Verify trigger ledger suppresses repeats cleanly
  const ledger = createTriggerLedger();
  assert.equal(hasTriggerPlayed(ledger, 'opening_citadel_descent'), false);
  markTriggerPlayed(ledger, 'opening_citadel_descent');
  assert.equal(hasTriggerPlayed(ledger, 'opening_citadel_descent'), true);
});

test('Wave 3.2: 23-Material Library preserves legacy 12-item catalog and binds cleanly across shaders & springs', () => {
  // Preserve Wave 1 test contract (UNIVERSE_MATERIAL_CATALOG length === 12)
  assert.equal(UNIVERSE_MATERIAL_CATALOG.length, 12);

  // Full 23-material master library
  assert.equal(MATERIAL_LIBRARY_23.length, 23);
  assert.equal(MATERIAL_LIBRARY_23_CODES.length, 23);

  const seenRamps = new Set();
  for (const code of REQUIRED_23_MATERIALS) {
    const m = getMaterial23(code);
    assert.ok(m, `Missing required material ${code}`);
    assert.equal(m.code, code);
    // All 9 craft/physical/glyph/breathing/lore fields present
    assert.ok(m.physicalProperties && typeof m.physicalProperties.densityKgM3 === 'number');
    assert.ok(typeof m.surfaceConstruction === 'string' && m.surfaceConstruction.length > 10);
    assert.ok(m.roughness && typeof m.roughness.base === 'number');
    assert.ok(m.colour && typeof m.colour.baseHex === 'string');
    assert.ok(typeof m.weathering === 'string' && m.weathering.length > 10);
    assert.ok(m.lightResponse && typeof m.lightResponse.specularModel === 'string');
    assert.ok(m.asciiGlyphGrammar && typeof m.asciiGlyphGrammar.tonalRamp === 'string' && m.asciiGlyphGrammar.tonalRamp.length >= 8);
    assert.ok(m.animationBreathingResponse && typeof m.animationBreathingResponse.profileKey === 'string');
    assert.ok(typeof m.loreRelevance === 'string' && m.loreRelevance.length > 10);
    // Mapped onto Wave 1's 15 GPU Material-ID banks (0..14)
    assert.ok(Number.isInteger(m.wave1MaterialFamilyId) && m.wave1MaterialFamilyId >= 0 && m.wave1MaterialFamilyId <= 14);
    seenRamps.add(m.asciiGlyphGrammar.tonalRamp);

    // Shader breath profile, shader 23 profile & secondary spring binding exist
    const idLower = code.toLowerCase();
    assert.ok(ASCII_MATERIAL_BREATH_PROFILES[idLower], `Missing breath profile for ${code}`);
    assert.ok(MATERIAL_23_SHADER_PROFILES[idLower], `Missing shader profile for ${code}`);
    assert.ok(resolveMaterial23ShaderProfile(code));
    assert.ok(MATERIAL_23_ANIMATION_BINDINGS[idLower], `Missing animation binding for ${code}`);
    assert.ok(resolveMaterial23AnimationResponse(code));
  }
  assert.ok(seenRamps.size >= 20, `Expected highly distinct tonal ramps across 23 materials, got ${seenRamps.size}`);

  // Compare contrast pairs via sampleMaterial23AsciiCell (zero-alloc out object)
  const outA = {};
  const outB = {};
  const pairs = [
    ['MARBLE', 'GRANITE'],
    ['BRONZE', 'STEEL'],
    ['CERAMIC', 'CRYSTAL'],
    ['FUR', 'BONE'],
    ['FIRE', 'ICE'],
  ];
  for (const [matA, matB] of pairs) {
    sampleMaterial23AsciiCell(matA, 0.72, 0.0, 0.0, 6, 4, 90, outA);
    sampleMaterial23AsciiCell(matB, 0.72, 0.0, 0.0, 6, 4, 90, outB);
    assert.ok(
      outA.glyph !== outB.glyph || outA.colorHex !== outB.colorHex,
      `Contrast pair ${matA} vs ${matB} must visibly diverge in glyph or color`
    );
  }
});

test('Wave 3.3: 233-Item Lore Audit enriches all 233 items with 0 Tristram leaks and 23/23 materials', () => {
  assert.equal(MASTER_233_ITEMS_CATALOG.length, 233);
  const loreKeys = Object.keys(KIZUNA_ITEM_LORE_233);
  assert.equal(loreKeys.length, 233);

  const validMaterialIds = new Set(REQUIRED_23_MATERIALS.map((c) => c.toLowerCase()));
  const usedMaterials = new Set();
  let bossChains = 0;
  let ordinaryStories = 0;
  let tristramLeaks = 0;

  for (const item of MASTER_233_ITEMS_CATALOG) {
    const rec = KIZUNA_ITEM_LORE_233[item.id];
    assert.ok(rec, `Missing lore entry for locked catalog item ${item.id}`);
    // Legacy required fields intact
    assert.ok(typeof rec.lore === 'string' && rec.lore.length > 30);
    assert.ok(typeof rec.flavorText === 'string' && rec.flavorText.length > 10);
    assert.ok(rec.metallurgy?.id && rec.spiritCraft?.id && rec.scifiFusion?.id && rec.scroll?.school);
    // Wave 3 10 structured fields intact
    assert.ok(typeof rec.creator === 'string' && rec.creator.length > 3);
    assert.ok(typeof rec.origin === 'string' && rec.origin.length > 3);
    assert.ok(Array.isArray(rec.materials) && rec.materials.length >= 1);
    for (const mat of rec.materials) {
      assert.ok(validMaterialIds.has(mat), `Invalid material "${mat}" on ${item.id}`);
      usedMaterials.add(mat);
    }
    assert.ok(typeof rec.historicalOwner === 'string' && rec.historicalOwner.length > 3);
    assert.ok(rec.bossFactionConnection && typeof rec.bossFactionConnection === 'object');
    assert.ok(typeof rec.purpose === 'string' && rec.purpose.length > 10);
    assert.ok(typeof rec.magicalProperty === 'string' && rec.magicalProperty.length > 10);
    assert.ok(typeof rec.currentLocation === 'string' && rec.currentLocation.length > 3);
    assert.ok(typeof rec.gameplayEffect === 'string' && rec.gameplayEffect.length > 3);
    assert.ok(typeof rec.visualIdentity === 'string' && rec.visualIdentity.length > 10);

    if (rec.storyType === 'boss_signature_chain') {
      bossChains++;
      const bfc = rec.bossFactionConnection;
      assert.ok(bfc.bossId && bfc.bossHistory && bfc.faction && bfc.location && bfc.worldEvent && bfc.itemAbilityChain,
        `Incomplete 6-link boss chain on ${item.id}`);
    } else {
      ordinaryStories++;
    }
    if (JSON.stringify(rec).toLowerCase().includes('tristram')) tristramLeaks++;
  }

  assert.equal(tristramLeaks, 0, 'Zero "Tristram" copycat strings allowed across all 233 items');
  assert.equal(usedMaterials.size, 23, `All 23 materials must appear across the 233-item catalog, got ${usedMaterials.size}`);
  assert.ok(bossChains >= 80, `Expected >= 80 boss-signature 6-link chains, got ${bossChains}`);
  assert.ok(ordinaryStories >= 100, `Expected >= 100 grounded artisan/traveler/merchant relics, got ${ordinaryStories}`);
});

test('Wave 3.4: Staged Worldbuilding enforces CREATOR_PROPOSAL boundary & preserves locked KPACK SHA-256', () => {
  assert.equal(CANON_APPROVAL_BOUNDARY.status, 'CREATOR_PROPOSAL');
  assert.equal(CIVILIZATIONS_AND_FACTIONS_PROPOSALS.length, 6);
  for (const f of CIVILIZATIONS_AND_FACTIONS_PROPOSALS) assert.equal(f.status, 'CREATOR_PROPOSAL');

  assert.equal(HISTORICAL_EVENTS_TIMELINE_PROPOSALS.length, 5);
  for (const e of HISTORICAL_EVENTS_TIMELINE_PROPOSALS) assert.equal(e.status, 'CREATOR_PROPOSAL');

  assert.equal(ANCIENT_TECH_AND_MAGIC_SYSTEMS_PROPOSALS.status, 'CREATOR_PROPOSAL');

  const bossKeys = Object.keys(BOSS_HISTORIES_30_PROPOSALS);
  assert.equal(bossKeys.length, 30);
  for (const k of bossKeys) {
    const bh = BOSS_HISTORIES_30_PROPOSALS[k];
    assert.ok(bh.faction && bh.location && bh.worldEvent && typeof bh.history === 'string' && bh.history.length > 20,
      `Incomplete boss history proposal for ${k}`);
  }

  assert.equal(WORLD_EASTER_EGGS_PROPOSALS.length, 12);
  for (const egg of WORLD_EASTER_EGGS_PROPOSALS) assert.equal(egg.status, 'CREATOR_PROPOSAL');

  // Verify all 6 SHA-256 protected benchmark packs match approved_boss_baselines.json 100%
  const protectedEntries = Object.entries(APPROVED_BOSS_BASELINES);
  assert.ok(protectedEntries.length >= 6, 'Expected at least 6 approved protected benchmark boss baselines');
  for (const [bossId, meta] of protectedEntries) {
    const relPath = meta.path || `models/pack/boss_${bossId}.kpack.json`;
    const expectedSha = meta.fileSha256;
    const actualSha = crypto.createHash('sha256').update(fs.readFileSync(relPath)).digest('hex');
    assert.equal(actualSha, expectedSha, `Protected benchmark KPACK mutated: ${relPath}`);
  }
});
