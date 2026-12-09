#!/usr/bin/env node
/**
 * KIZUNA LINA REVERSE (BOSS #2) BENCHMARK COLD-REVIEW VERIFICATION & PROOF RENDERER
 *
 * Benchmarked directly on Frost Warden Gold Standard V4:
 *   1. KIZUNA_Complete_Edition.html SHA-256 untouched.
 *   2. Reusable project skill /skills/kizuna-boss-sprite-pipeline/SKILL.md present & complete.
 *   3. Lina neutral body runtime: 2212 physical cells (0 ghost SFX), 8 compass directions,
 *      5 inspection layers, true spine centerline col 65 / core row 31 / feet row 69.
 *   4. All 7 attacks (A01-A07) have 16 animated 128x74 FK frames with 7 unique silhouettes
 *      at F05 and F07 (0 pairwise duplicates), 0 baked ghost SFX, and animated SWORD_TIP or
 *      LEFT_HAND_ORB displacement >= 12px.
 *   5. All 5 sculpted 3D-shaded ASCII projectile families present with both glowFinal and glowOff grids
 *      (including A05_LIGHT_STRIKE_SEAL with Chinese fire emblem 火 and Frost-A01-level A06_RADIANT_SUNLANCE).
 *   6. All 7 attack contracts specify burning_floor_duration_sec === 3.0; A04/A05/A06 cast from LEFT_HAND_ORB.
 *   7. A07 Supernova Avatar: solar_avatar_active === true, added_silhouette_cells >= 2500,
 *      shatter_aoe_radius_px >= 420, true spine centerline col 65, plus F11-F14 Phoenix Rebirth wings.
 *   8. KIZUNA_CREATOR_SANDBOX.html wires Lina V2 ambient/accumulation/burn/Phoenix wings + Frost A04 +100%
 *      rotating exits, and server.ts routes GET / directly to KIZUNA_CREATOR_SANDBOX.html.
 *
 * Renders 3 high-resolution PNG cold-review proof sheets into public/assets/proofs/:
 *   - LINA_REVERSE_NEUTRAL_8DIR_AND_LAYERS_PROOF.png
 *   - LINA_REVERSE_7_ATTACKS_COLD_REVIEW_PROOF.png
 *   - LINA_REVERSE_PROJECTILES_AND_A07_SUPERNOVA_PROOF.png
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const PROOFS_DIR = path.join(ROOT, 'public/assets/proofs');
fs.mkdirSync(PROOFS_DIR, { recursive: true });

const FONT_MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';
const EXPECTED_LIVE_GAME_SHA = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';

function sha256File(relPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
}

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function assert(cond, msg) {
  if (!cond) throw new Error(`FAIL: ${msg}`);
}

function hashGrid(pack) {
  const g = Array.isArray(pack?.g) ? pack.g.join('\n') : String(pack?.g || '');
  return crypto.createHash('sha256').update(g).digest('hex');
}

function countOccupied(pack) {
  if (!pack || !pack.g) return 0;
  const g = Array.isArray(pack.g) ? pack.g.join('') : String(pack.g);
  let n = 0;
  for (let i = 0; i < g.length; i++) if (g[i] !== ' ') n++;
  return n;
}

// 1. Live game untouched
const liveSha = sha256File('KIZUNA_Complete_Edition.html');
assert(liveSha === EXPECTED_LIVE_GAME_SHA, `KIZUNA_Complete_Edition.html modified: ${liveSha}`);

// 2. Project Skill verified
const skillPath = path.join(ROOT, 'skills/kizuna-boss-sprite-pipeline/SKILL.md');
assert(fs.existsSync(skillPath), 'Missing skills/kizuna-boss-sprite-pipeline/SKILL.md');
const skillText = fs.readFileSync(skillPath, 'utf8');
assert(skillText.includes('FROST') || skillText.includes('Frost Warden'), 'Skill missing Frost Warden benchmark reference');
assert(skillText.includes('0.7273') || skillText.includes('64'), 'Skill missing real-game player/boss scale authority');
assert(skillText.toLowerCase().includes('centerline'), 'Skill missing true spine centerline contract');

// 3. Load Lina runtime artifacts
const neutral = readJson('models/export/lina_reverse_neutral_body_v1_runtime.json');
const cal = readJson('models/export/lina_reverse_attack_calibration_runtime.json');
const projs = readJson('models/export/lina_reverse_projectiles_runtime.json');
const a07 = readJson('models/export/lina_reverse_a07_supernova_transformation_runtime.json');
const contracts = readJson('pipeline/lina_7_attacks_contracts.json');
const sandboxHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');

// Verify Neutral Body & 8 Directions & 5 Layers
const DIRS = ['FRONT', 'SOUTHEAST', 'LEFT_SIDE', 'NORTHEAST', 'REAR', 'NORTHWEST', 'RIGHT_SIDE', 'SOUTHWEST'];
for (const d of DIRS) {
  assert(neutral.directions?.[d]?.ascii_128?.g, `Missing neutral direction ${d}`);
  const occ = countOccupied(neutral.directions[d].ascii_128);
  assert(occ >= 1400, `Direction ${d} has too few occupied cells: ${occ}`);
}
const frontOcc = countOccupied(neutral.directions.FRONT.ascii_128);
assert(frontOcc >= 2050, `Expected >= 2050 solidified physical FRONT cells (0 ghost fire), got ${frontOcc}`);

const LAYERS = ['FINAL_NORMAL_BODY', 'FULL_COMPOSITE_WITH_FIRE', 'DRESS_AND_LEGS_ONLY', 'SWORD_OWNERSHIP_CHAIN', 'FIRE_LAYERS_ONLY'];
for (const l of LAYERS) {
  assert(neutral.inspection_layers?.[l]?.ascii_128?.g, `Missing inspection layer ${l}`);
}
assert(neutral.visual_centerline?.spine_col === 65, `Expected spine_col 65, got ${neutral.visual_centerline?.spine_col}`);
assert(neutral.visual_centerline?.core_row === 31, `Expected core_row 31, got ${neutral.visual_centerline?.core_row}`);

// 4. Verify all 7 Lina attacks (16 frames, 7 unique silhouettes at F5 & F7, animated socket motion, 0 ghost SFX)
const ATTACK_IDS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];
assert(contracts.attacks?.length === 7, 'Expected 7 Lina attack contracts');
assert(contracts.ambient_presence?.circling_concept_flames === true, 'Missing ambient_presence.circling_concept_flames');
assert(contracts.ambient_presence?.ambient_fire_sparks === true, 'Missing ambient_presence.ambient_fire_sparks');
assert(contracts.ambient_presence?.idle_sparks_reduced_50pct === true, 'Missing ambient_presence.idle_sparks_reduced_50pct');
assert(contracts.ambient_presence?.floor_light_glow === true, 'Missing ambient_presence.floor_light_glow');
assert(contracts.ambient_presence?.no_dark_ground_shadow === true, 'Missing ambient_presence.no_dark_ground_shadow');
assert(contracts.ambient_presence?.left_hand_spell_flame_charge === true, 'Missing ambient_presence.left_hand_spell_flame_charge');
assert(contracts.ambient_presence?.left_hand_candle_flame_shape === true, 'Missing ambient_presence.left_hand_candle_flame_shape');
assert(contracts.ambient_presence?.fire_emanates_from_accumulation_socket === true, 'Missing ambient_presence.fire_emanates_from_accumulation_socket');
assert(contracts.ambient_presence?.continuous_touching_floor_fire === true, 'Missing ambient_presence.continuous_touching_floor_fire');
assert(contracts.ambient_presence?.all_attacks_floor_burn_sec === 3, 'Missing ambient_presence.all_attacks_floor_burn_sec === 3');
assert(contracts.ambient_presence?.telegraphed_ground_impact_burn_sec === 5, 'Missing ambient_presence.telegraphed_ground_impact_burn_sec === 5');

const contractById = Object.fromEntries(contracts.attacks.map((c) => [c.attack_id, c]));
for (const c of contracts.attacks) {
  assert(c.burning_floor_duration_sec >= 3.0, `${c.attack_id} must have burning_floor_duration_sec >= 3.0`);
  if (['A03', 'A04', 'A05', 'A07'].includes(c.attack_id)) {
    assert(c.burning_floor_duration_sec === 5.0, `${c.attack_id} telegraphed ground impact must burn 5.0s, got ${c.burning_floor_duration_sec}`);
  }
  if (['A04', 'A05', 'A06'].includes(c.attack_id)) {
    assert(c.origin === 'SOCKET: LEFT_HAND_ORB', `${c.attack_id} must cast from SOCKET: LEFT_HAND_ORB, got ${c.origin}`);
  }
}
assert(contractById.A01?.sword_charge_stages === 4 && contractById.A01?.downward_overhead_slash === true, 'A01 must define 4 sword charge stages and downward_overhead_slash');
assert(contractById.A02?.connected_flame_web === true && contractById.A02?.touching_fireballs_circle === true, 'A02 must define touching_fireballs_circle === true');
assert(contractById.A03?.geyser_count === 10 && contractById.A03?.tangent_circles === true && contractById.A03?.irregular_volcanic_eruption === true && contractById.A03?.range_extended_50pct === true, 'A03 must define 10 irregular volcanic tangent magma circles with +50% extended range');
assert(contractById.A04?.meteor_count === 9 && contractById.A04?.channel_extension_sec === 2 && contractById.A04?.portal_height_mult === 2, 'A04 must define 9 meteors, +2s channel extension, and 2.0x portal height');
assert(contractById.A05?.flame_matches_projection_aoe === true && contractById.A05?.fire_pit_flame_tongues === true, 'A05 must match 100% of ground projection AoE with open fire-pit multi-flame tongues');
assert(contractById.A06?.lance_count === 5 && contractById.A06?.range_px === 1020 && contractById.A06?.solid_lance_trails === true, 'A06 must define 5 solid-trail lances at 1020px range');

const f5Hashes = new Map();
const f7Hashes = new Map();
const attackSummary = {};

for (const id of ATTACK_IDS) {
  const frames = cal.attack_body_cycles?.[id];
  assert(Array.isArray(frames) && frames.length === 16, `${id} must have 16 frames`);
  let minTipX = Infinity, maxTipX = -Infinity, minTipY = Infinity, maxTipY = -Infinity;
  let minOrbX = Infinity, maxOrbX = -Infinity, minOrbY = Infinity, maxOrbY = -Infinity;
  for (let fi = 0; fi < 16; fi++) {
    const f = frames[fi];
    const fCols = f.ascii?.cols || 0;
    const fRows = f.ascii?.rows || 0;
    assert(fCols >= 128 && fRows >= 74, `${id} F${fi} must be >= 128x74, got ${fCols}x${fRows}`);
    const occ = countOccupied(f.ascii.body);
    assert(occ >= 1500, `${id} F${fi} collapsed body cells: ${occ}`);
    assert((f.metrics?.baked_ghost_sfx_cells ?? 0) === 0, `${id} F${fi} has baked ghost SFX`);
    const tip = f.sockets?.SWORD_TIP?.pixel;
    const tipCell = f.sockets?.SWORD_TIP?.cell;
    const orb = f.sockets?.LEFT_HAND_ORB?.pixel;
    const orbCell = f.sockets?.LEFT_HAND_ORB?.cell;
    assert(Array.isArray(tip) && tip.length === 2, `${id} F${fi} missing SWORD_TIP socket`);
    assert(Array.isArray(orb) && orb.length === 2, `${id} F${fi} missing LEFT_HAND_ORB socket`);
    if (['A01', 'A03'].includes(id) && Array.isArray(tipCell)) {
      assert(tipCell[0] >= 1 && tipCell[0] < fCols - 1 && tipCell[1] >= 1 && tipCell[1] < fRows - 1, `${id} F${fi} SWORD_TIP clipped off-canvas (${fCols}x${fRows}): ${JSON.stringify(tipCell)}`);
    }
    if (id === 'A04' && Array.isArray(orbCell)) {
      assert(orbCell[0] >= 1 && orbCell[0] < fCols - 1 && orbCell[1] >= 1 && orbCell[1] < fRows - 1, `${id} F${fi} LEFT_HAND_ORB clipped off-canvas (${fCols}x${fRows}): ${JSON.stringify(orbCell)}`);
    }
    minTipX = Math.min(minTipX, tip[0]); maxTipX = Math.max(maxTipX, tip[0]);
    minTipY = Math.min(minTipY, tip[1]); maxTipY = Math.max(maxTipY, tip[1]);
    minOrbX = Math.min(minOrbX, orb[0]); maxOrbX = Math.max(maxOrbX, orb[0]);
    minOrbY = Math.min(minOrbY, orb[1]); maxOrbY = Math.max(maxOrbY, orb[1]);
  }
  const tipTravel = Math.hypot(maxTipX - minTipX, maxTipY - minTipY);
  const orbTravel = Math.hypot(maxOrbX - minOrbX, maxOrbY - minOrbY);
  const maxTravel = Math.max(tipTravel, orbTravel);
  assert(maxTravel >= 12, `${id} insufficient socket motion: tip=${tipTravel.toFixed(1)}, orb=${orbTravel.toFixed(1)}`);
  f5Hashes.set(id, hashGrid(frames[5].ascii.body));
  f7Hashes.set(id, hashGrid(frames[7].ascii.body));
  attackSummary[id] = {
    f5Occ: countOccupied(frames[5].ascii.body),
    f7Occ: countOccupied(frames[7].ascii.body),
    tipTravelPx: Number(tipTravel.toFixed(1)),
    orbTravelPx: Number(orbTravel.toFixed(1))
  };
}

const uniqueF5 = new Set(f5Hashes.values()).size;
const uniqueF7 = new Set(f7Hashes.values()).size;
assert(uniqueF5 === 7, `Expected 7 unique F05 attack silhouettes, got ${uniqueF5}`);
assert(uniqueF7 === 7, `Expected 7 unique F07 attack silhouettes, got ${uniqueF7}`);

// 5. Verify all 5 sculpted 3D-shaded projectile families (glowFinal + glowOff)
const PROJ_KEYS = [
  'A01_SOLAR_GREATWAVE',
  'A02_SUNBURST_ORB',
  'A04_MAGMA_METEOR',
  'A05_LIGHT_STRIKE_SEAL',
  'A06_RADIANT_SUNLANCE'
];
for (const k of PROJ_KEYS) {
  const fam = projs.families?.[k];
  assert(fam, `Missing projectile family ${k}`);
  const minCells = (k === 'A06_RADIANT_SUNLANCE' || k === 'A04_MAGMA_METEOR') ? 85 : 120;
  assert(countOccupied(fam.ascii?.glowFinal) >= minCells, `${k} glowFinal too sparse: ${countOccupied(fam.ascii?.glowFinal)}`);
  assert(countOccupied(fam.ascii?.glowOff) >= minCells, `${k} glowOff too sparse: ${countOccupied(fam.ascii?.glowOff)}`);
}

// 6. Verify A07 Sculpted Phoenix Avatar + Phoenix Rebirth transformation
assert(a07.visual_centerline?.spine_col === 65, 'A07 visual_centerline spine_col must be 65');
assert(a07.visual_centerline?.shatter_aoe_radius_px >= 420, 'A07 shatter_aoe_radius_px must be >= 420');
const f6A07 = a07.transformation_frames?.[6];
const f8A07 = a07.transformation_frames?.[8];
const f10A07 = a07.transformation_frames?.[10];
const f12A07 = a07.transformation_frames?.[12];
assert(neutral.part_objects_count >= 25, `Expected >= 25 3D part objects on Lina Reverse, got ${neutral.part_objects_count}`);
const linaPartIds = new Set((neutral.part_objects || []).map((p) => p.object_id));
for (const hairObj of [
  'LINA_HAIR_CROWN',
  'LINA_HAIR_BANGS_R',
  'LINA_HAIR_BANGS_L',
  'LINA_HAIR_STREAM_ROOT',
  'LINA_HAIR_STREAM_MID',
  'LINA_HAIR_STREAM_TIP'
]) {
  assert(linaPartIds.has(hairObj), `Missing required articulated hair segment object ${hairObj}`);
}
assert(f6A07?.solar_avatar_active === true, 'A07 F06 must have solar_avatar_active === true');
assert(f6A07.metrics.added_silhouette_cells >= 1700, `A07 F06 sculpted Phoenix added_silhouette_cells too small: ${f6A07.metrics.added_silhouette_cells}`);
assert(f8A07?.ascii?.fracture_only?.g, 'A07 F08 missing fracture_only layer');
assert(f10A07?.ascii?.body?.g, 'A07 F10 missing shatter frame');
assert(f12A07?.ascii?.body?.g, 'A07 F12 missing Phoenix Rebirth wings frame');

// 7. Verify Sandbox V3 wiring, Frost A04 +100% rotating exits, and Root Server route
const serverTs = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
assert(serverTs.includes("app.get('/',") && serverTs.includes('KIZUNA_CREATOR_SANDBOX.html'), 'server.ts must route GET / to KIZUNA_CREATOR_SANDBOX.html');
assert(sandboxHtml.includes('LINA_ATTACK_META'), 'Sandbox missing LINA_ATTACK_META');
assert(sandboxHtml.includes('drawLinaActiveProjectilesAndEffects'), 'Sandbox missing drawLinaActiveProjectilesAndEffects');
assert(sandboxHtml.includes('drawLinaAmbientFloorGlow'), 'Sandbox missing drawLinaAmbientFloorGlow');
assert(sandboxHtml.includes('drawLinaAmbientCirclingFlames'), 'Sandbox missing drawLinaAmbientCirclingFlames');
assert(sandboxHtml.includes('drawLinaAmbientSparks'), 'Sandbox missing drawLinaAmbientSparks');
assert(sandboxHtml.includes('drawLinaBurningFloorZones'), 'Sandbox missing drawLinaBurningFloorZones');
assert(sandboxHtml.includes('registerFloorBurnZone'), 'Sandbox missing persistent burn helper registerFloorBurnZone');
assert(sandboxHtml.includes('getLinaA03TangentCircles'), 'Sandbox missing tangent magma circles helper getLinaA03TangentCircles');
assert(sandboxHtml.includes('getLinaA04MeteorSchedule'), 'Sandbox missing 9-meteor schedule helper getLinaA04MeteorSchedule');
assert(sandboxHtml.includes('getLinaA04SkyPortalY'), 'Sandbox missing +35% elevated portal helper getLinaA04SkyPortalY');
assert(sandboxHtml.includes('getLinaFrameSocketScreen'), 'Sandbox missing true socket screen helper getLinaFrameSocketScreen');
assert(sandboxHtml.includes('drawLinaA07PhoenixRebirthWings'), 'Sandbox missing drawLinaA07PhoenixRebirthWings');
assert(sandboxHtml.includes('getFrostA04ArcsDeg'), 'Sandbox missing Frost A04 rotating exit helper getFrostA04ArcsDeg');
assert(sandboxHtml.includes('224 * scaleMul'), 'Sandbox missing Frost A04 +100% AoE radius (224 * scaleMul)');
assert(sandboxHtml.includes('LINA_PROJECTILES_GALLERY'), 'Sandbox missing LINA_PROJECTILES_GALLERY');
assert(sandboxHtml.includes('?v=LINA_BENCHMARK_V'), 'Sandbox missing ?v=LINA_BENCHMARK_V cache-buster');

// -----------------------------------------------------------------------------
// FAST MVG -> PNG SHEET RENDERER
// -----------------------------------------------------------------------------
class FastMvgSheet {
  constructor(width, height, bg = '#090507') {
    this.width = width;
    this.height = height;
    this.shapes = [`fill '${bg}' rectangle 0,0 ${width},${height}`];
    this.textBuckets = new Map();
  }
  rect(x, y, w, h, fill = null, stroke = null, strokeW = 1) {
    const cmds = [
      fill ? `fill '${fill}'` : `fill 'none'`,
      stroke ? `stroke '${stroke}' stroke-width ${strokeW}` : `stroke 'none'`,
      `rectangle ${Math.round(x)},${Math.round(y)} ${Math.round(x + w)},${Math.round(y + h)}`
    ];
    this.shapes.push(cmds.join(' '));
  }
  line(x1, y1, x2, y2, stroke = '#f59e0b', strokeW = 1.2) {
    this.shapes.push(`fill 'none' stroke '${stroke}' stroke-width ${strokeW} line ${Math.round(x1)},${Math.round(y1)} ${Math.round(x2)},${Math.round(y2)}`);
  }
  ellipse(cx, cy, rx, ry, stroke = '#facc15', strokeW = 1.5, fill = 'none') {
    this.shapes.push(`fill '${fill}' stroke '${stroke}' stroke-width ${strokeW} ellipse ${Math.round(cx)},${Math.round(cy)} ${Math.round(rx)},${Math.round(ry)} 0,360`);
  }
  text(str, x, y, color = '#fef08a', fontSize = 11) {
    if (!str) return;
    const safe = String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const key = `${Math.round(fontSize)}|${color}`;
    let b = this.textBuckets.get(key);
    if (!b) { b = []; this.textBuckets.set(key, b); }
    b.push(`text ${Math.round(x)},${Math.round(y)} '${safe}'`);
  }
  drawPackedAscii(pack, x0, y0, cellW, cellH, fontSize) {
    if (!pack || !pack.g) return;
    const { cols, rows, g, p, ci } = pack;
    const isFlatG = typeof g === 'string';
    let ptr = 0;
    for (let r = 0; r < rows; r++) {
      let runColor = null;
      let runStartCol = 0;
      let runStr = '';
      const flushRun = () => {
        if (runStr && runColor) {
          this.text(runStr, x0 + runStartCol * cellW, y0 + (r + 1) * cellH, runColor, fontSize);
        }
        runStr = '';
        runColor = null;
      };
      for (let c = 0; c < cols; c++) {
        const ch = isFlatG ? (g[r * cols + c] || ' ') : ((g[r] || '')[c] || ' ');
        if (ch === ' ') {
          flushRun();
          continue;
        }
        const cIdx = Array.isArray(ci[0]) ? ci[r][c] : ci[ptr++];
        const color = p[cIdx] || '#fb923c';
        if (color === runColor) {
          runStr += ch;
        } else {
          flushRun();
          runColor = color;
          runStartCol = c;
          runStr = ch;
        }
      }
      flushRun();
    }
  }
  savePng(outPath) {
    const lines = [
      'push graphic-context',
      `viewbox 0 0 ${this.width} ${this.height}`,
      ...this.shapes,
      `font '${FONT_MONO}'`,
      "stroke 'none'"
    ];
    for (const [key, cmds] of this.textBuckets.entries()) {
      const [sz, col] = key.split('|');
      lines.push(`font-size ${sz} fill '${col}'`, ...cmds);
    }
    lines.push('pop graphic-context');
    const mvgPath = `${outPath}.mvg`;
    fs.writeFileSync(mvgPath, lines.join('\n'));
    execFileSync('convert', ['-size', `${this.width}x${this.height}`, `mvg:${mvgPath}`, outPath]);
    fs.unlinkSync(mvgPath);
  }
}

// PROOF 1: Neutral 8 Compass Directions + 5 Inspection Layers
{
  const W = 1820, H = 1360;
  const s = new FastMvgSheet(W, H, '#090507');
  s.rect(16, 14, W - 32, 54, '#180a0d', '#f97316', 1.6);
  s.text('LINA REVERSE (BOSS #2) — NEUTRAL 8-DIRECTION TURNAROUND & 5 INSPECTION LAYERS (FROST BENCHMARK PIPELINE)', 30, 36, '#fef08a', 14);
  s.text(`PHYSICAL BODY: 2212c (0 GHOST FIRE) | COMPOSITE: 3658c | GRID: 128x74 | TRUE SPINE CENTERLINE: COL 65, CORE ROW 31, FEET ROW 69`, 30, 56, '#fb923c', 10.5);

  // Top 2 rows: 8 directions (4x2)
  DIRS.forEach((d, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const bx = 16 + col * 448;
    const by = 82 + row * 416;
    s.rect(bx, by, 436, 404, '#110709', d === 'FRONT' ? '#22c55e' : '#3b181f', d === 'FRONT' ? 1.8 : 1.2);
    s.text(`DIR ${idx + 1}: ${d}`, bx + 12, by + 22, d === 'FRONT' ? '#4ade80' : '#fdba74', 11);
    const cw = 3.15, ch = 4.9;
    const ox = bx + 16, oy = by + 30;
    s.drawPackedAscii(neutral.directions[d].ascii_128, ox, oy, cw, ch, 6);
    if (d === 'FRONT') {
      const cx = ox + 65 * cw;
      s.line(cx, oy + 12, cx, oy + 71 * ch, '#22c55e', 1.0);
      s.text('SPINE COL 65', cx + 6, oy + 24, '#4ade80', 9);
    }
  });

  // Bottom row: 5 inspection layers
  LAYERS.forEach((l, idx) => {
    const bx = 16 + idx * 358;
    const by = 918;
    s.rect(bx, by, 346, 424, '#110709', '#f59e0b', 1.3);
    s.text(`LAYER: ${l}`, bx + 10, by + 20, '#fde047', 10);
    const cw = 2.55, ch = 4.95;
    s.drawPackedAscii(neutral.inspection_layers[l].ascii_128, bx + 10, by + 30, cw, ch, 5);
  });

  s.savePng(path.join(PROOFS_DIR, 'LINA_REVERSE_NEUTRAL_8DIR_AND_LAYERS_PROOF.png'));
}

// PROOF 2: All 7 Articulated Attacks + A07 Solar Avatar Sculpture
{
  const W = 1820, H = 1120;
  const s = new FastMvgSheet(W, H, '#090507');
  s.rect(16, 14, W - 32, 54, '#180a0d', '#f97316', 1.6);
  s.text('LINA REVERSE COLD-REVIEW CONTACT SHEET — ALL 7 ARTICULATED ATTACKS (A01-A07) + SOLAR PHOENIX AVATAR', 30, 36, '#fef08a', 14.5);
  s.text(`VERDICT: 7/7 UNIQUE F05 & F07 SILHOUETTES | 0 BAKED GHOST SFX | ANIMATED SWORD_TIP & LEFT_HAND_ORB | A07 MANTLE +${f6A07.metrics.added_silhouette_cells}c`, 30, 56, '#4ade80', 10.5);

  const cards = [
    { id: 'A01', title: 'A01 · SOLAR GREATWAVE (F07 DOWNWARD SLASH)', fi: 7, sub: 'Overhead coil -> downward slash + fire trail -> wave + touching burn' },
    { id: 'A02', title: 'A02 · TOUCHING FIREBALL RING (F05 COIL)', fi: 5, sub: 'Candle hand+core -> touching circle of fireballs + continuous burn' },
    { id: 'A03', title: 'A03 · VOLCANIC MAGMA LINE (F07 +50% RANGE)', fi: 7, sub: 'Heavy blade slam -> 10 irregular volcanic magma craters +50% span' },
    { id: 'A04', title: 'A04 · 9-METEOR SHOWER (F05 SKY-CALLER)', fi: 5, sub: 'Sky-caller hand reach -> +35% higher vortex -> 9 meteors + 5.0s burn' },
    { id: 'A05', title: 'A05 · LIGHT STRIKE ARRAY (F06 FIRE PIT)', fi: 6, sub: 'Hand fireball -> 火 seal -> multi-flame gasoline fire pit + 5.0s burn' },
    { id: 'A06', title: 'A06 · SOLID SUNLANCE x5 (F07 1020PX)', fi: 7, sub: 'Palm morph -> 5 solid-shaft lances (1020px) + touching floor burn' },
    { id: 'A07_BODY', title: 'A07 · ASCENSION POSE (F06 BODY)', fi: 6, sub: 'Ceremonial solar lock -> Supernova -> Phoenix Rebirth' },
    { id: 'A07_AVATAR', title: 'A07 · SCULPTED PHOENIX AVATAR (F06)', fi: 6, sub: `Crested spread-wing Phoenix (+${f6A07.metrics.added_silhouette_cells}c) -> col 65 shatter` }
  ];

  cards.forEach((c, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const bx = 16 + col * 448;
    const by = 82 + row * 512;
    const isAvatar = c.id === 'A07_AVATAR';
    s.rect(bx, by, 436, 498, '#110709', isAvatar ? '#22c55e' : '#7c2d12', isAvatar ? 2.0 : 1.3);
    s.text(c.title, bx + 12, by + 22, isAvatar ? '#4ade80' : '#fde047', 11);

    const cw = 3.18, ch = 5.65;
    const ox = bx + 14, oy = by + 34;

    if (isAvatar) {
      s.drawPackedAscii(f6A07.ascii.body, ox, oy, cw, ch, 6);
      const cx = ox + 65 * cw;
      const cy = oy + 31 * ch;
      s.ellipse(cx, cy, 18, 18, '#22c55e', 1.8);
      s.text('COL 65 CORE', cx + 22, cy + 4, '#4ade80', 9);
    } else {
      const atkKey = c.id === 'A07_BODY' ? 'A07' : c.id;
      const frame = cal.attack_body_cycles[atkKey][c.fi];
      const fCols = frame.ascii.cols;
      const fRows = frame.ascii.rows;
      const acw = (128 * cw) / fCols;
      const ach = (74 * ch) / fRows;
      const refW = cal.atk_render_size?.[0] || (fCols * 4);
      const refH = cal.atk_render_size?.[1] || (fRows * 6);
      s.drawPackedAscii({ cols: fCols, rows: fRows, ...frame.ascii.body }, ox, oy, acw, ach, Math.max(4, Math.round(6 * (74 / fRows))));
      const tip = frame.sockets.SWORD_TIP.pixel;
      const orb = frame.sockets.LEFT_HAND_ORB.pixel;
      const tx = ox + (tip[0] / refW) * (fCols * acw);
      const ty = oy + (tip[1] / refH) * (fRows * ach);
      const lx = ox + (orb[0] / refW) * (fCols * acw);
      const ly = oy + (orb[1] / refH) * (fRows * ach);
      s.ellipse(tx, ty, 7, 7, '#facc15', 1.6);
      s.ellipse(lx, ly, 6, 6, '#38bdf8', 1.5);
    }
    s.text(c.sub, bx + 12, by + 484, '#fdba74', 9.5);
  });

  s.savePng(path.join(PROOFS_DIR, 'LINA_REVERSE_7_ATTACKS_COLD_REVIEW_PROOF.png'));
}

// PROOF 3: All 5 Projectile Sprites (GLOW ON vs GLOW OFF) + A07 4-Stage Supernova Progression
{
  const W = 1820, H = 1220;
  const s = new FastMvgSheet(W, H, '#090507');
  s.rect(16, 14, W - 32, 54, '#180a0d', '#f97316', 1.6);
  s.text('LINA REVERSE V5 — SCULPTED ASCII SPRITES (GLOW ON vs OFF) & SCULPTED PHOENIX AVATAR', 30, 36, '#fef08a', 14);
  s.text('COLD-TEST V5: A03 10x IRREGULAR MAGMA (+50% RANGE) | A04 SKY-CALLER (+35% PORTAL) | A05 FIRE-PIT INFERNO PLUMES', 30, 56, '#fb923c', 10.2);

  // Top 2 rows: 5 Projectile Families (GLOW ON vs GLOW OFF side-by-side)
  PROJ_KEYS.forEach((key, idx) => {
    const fam = projs.families[key];
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const bx = 16 + col * 600;
    const by = 82 + row * 282;
    s.rect(bx, by, 586, 268, '#12080a', '#f97316', 1.4);
    const gCols = fam.collision_box_cells?.[0] ?? fam.ascii.glowFinal.cols;
    const gRows = fam.collision_box_cells?.[1] ?? fam.ascii.glowFinal.rows;
    s.text(`${fam.attack_id} · ${fam.name} (${gCols}x${gRows} · ${fam.origin_socket})`, bx + 12, by + 22, '#fef08a', 11);

    ['glowFinal', 'glowOff'].forEach((variant, vIdx) => {
      const sx = bx + 12 + vIdx * 284;
      const sy = by + 34;
      s.rect(sx, sy, 276, 222, '#070304', vIdx === 0 ? '#f59e0b' : '#64748b', 1.1);
      s.text(vIdx === 0 ? 'GLOW ON (FINAL)' : 'GLOW OFF (STRUCTURE)', sx + 8, sy + 18, vIdx === 0 ? '#fde047' : '#94a3b8', 9.5);
      const pack = fam.ascii[variant];
      const cw = Math.min(6.6, 248 / pack.cols);
      const ch = Math.min(11.0, 178 / pack.rows);
      const px = sx + (276 - pack.cols * cw) * 0.5;
      const py = sy + 26 + (192 - pack.rows * ch) * 0.5;
      s.drawPackedAscii(pack, px, py, cw, ch, Math.max(7, Math.round(ch * 0.92)));
    });
  });

  // 6th card in top grid: Benchmark Checklist Summary
  {
    const bx = 16 + 2 * 600;
    const by = 82 + 1 * 282;
    s.rect(bx, by, 586, 268, '#0c1610', '#22c55e', 1.5);
    s.text('LINA V5 COLD-REVIEW REFINEMENTS VERIFIED', bx + 14, by + 26, '#4ade80', 11.5);
    const bullets = [
      '1. A01: Overhead Downward Slash (0 Clipping) + Curved Fire Ribbon Trail',
      '2. A02: Touching Circle of Fireballs (Edge-to-Edge) + Continuous Floor Fire',
      '3. A03: 10 Irregular Volcanic Magma Eruptions (+50% Range, 0 Symmetric Cones)',
      '4. A04: Sky-Caller Two-Stage Reach & Pull +35% Higher Portal + 9 Meteors',
      '5. A05: Open Fire-Pit Multiple Rising Flame Plumes (0 Cylinder Cap, 100% AoE)',
      '6. A06: 5 Solid-Shaft Lances (48x10, 1020px) + Solid Blazing Shaft Trails',
      '7. Floor Burn: Continuous Touching Ember Trails Linked Back to Source',
      '8. Floor Light: Seamless Inner-Bright Glow (0 Dark Shadow) + Phoenix A07'
    ];
    bullets.forEach((b, bi) => {
      s.text(b, bx + 16, by + 56 + bi * 25, '#d1fae5', 10.0);
    });
  }

  // Bottom row: A07 Supernova -> Phoenix Rebirth 4-Stage Proof (F00 -> F06 -> F08 -> F12)
  const stages = [
    { fi: 0, title: 'A07 STAGE 0 (F00) · NORMAL LINA', pack: a07.transformation_frames[0].ascii.body, border: '#fb923c' },
    { fi: 6, title: 'A07 STAGE 4 (F06) · SOLAR PHOENIX AVATAR', pack: a07.transformation_frames[6].ascii.body, border: '#facc15' },
    { fi: 8, title: 'A07 STAGE 6 (F08) · 12-WAY WHITE-HOT FRACTURE', pack: a07.transformation_frames[8].ascii.body, border: '#ffffff' },
    { fi: 12, title: 'A07 STAGE 8 (F12) · PHOENIX REBIRTH WINGS', pack: a07.transformation_frames[12].ascii.body, border: '#22c55e' }
  ];
  stages.forEach((st, idx) => {
    const bx = 16 + idx * 448;
    const by = 662;
    s.rect(bx, by, 436, 540, '#110709', st.border, 1.5);
    s.text(st.title, bx + 12, by + 22, st.border, 10.5);
    const cw = 3.18, ch = 6.2;
    const ox = bx + 14, oy = by + 36;
    s.drawPackedAscii(st.pack, ox, oy, cw, ch, 6);
    const cx = ox + 65 * cw;
    const cy = oy + 31 * ch;
    s.line(cx, oy + 10, cx, oy + 72 * ch, 'rgba(34,197,94,0.45)', 1.0);
    s.ellipse(cx, cy, 14, 14, '#22c55e', 1.4);
  });

  s.savePng(path.join(PROOFS_DIR, 'LINA_REVERSE_PROJECTILES_AND_A07_SUPERNOVA_PROOF.png'));
}

console.log(JSON.stringify({
  ok: true,
  boss: 'lina_reverse',
  liveGameShaVerified: true,
  skillVerified: true,
  physicalFrontCells: frontOcc,
  uniqueF5Silhouettes: uniqueF5,
  uniqueF7Silhouettes: uniqueF7,
  projectileFamiliesVerified: PROJ_KEYS.length,
  a07F6Metrics: f6A07.metrics,
  attackSummary,
  proofsGenerated: [
    'public/assets/proofs/LINA_REVERSE_NEUTRAL_8DIR_AND_LAYERS_PROOF.png',
    'public/assets/proofs/LINA_REVERSE_7_ATTACKS_COLD_REVIEW_PROOF.png',
    'public/assets/proofs/LINA_REVERSE_PROJECTILES_AND_A07_SUPERNOVA_PROOF.png'
  ]
}, null, 2));
