#!/usr/bin/env node
/**
 * KIZUNA FROST 7-ATTACK BARE-SHOULDERS V2 COLD-REVIEW VERIFICATION & CONTACT SHEET RENDERER
 *
 * Machine-verifies:
 *   1. KIZUNA_Complete_Edition.html SHA-256 untouched.
 *   2. Zero legacy pauldron hashes anywhere in calibration, A03, or A07 runtimes.
 *   3. All 7 attacks (A01-A07) have 16 animated 108x60 V2 frames in attack_body_cycles
 *      with distinct mid-attack silhouettes (0 pairwise duplicates at F5/F7), animated
 *      STAFF_TIP displacement, and zero baked ghost SFX.
 *   4. All approved/frozen attack contracts intact (A01 8x18 25%, A02 carrier orb c5140ea0266049a4,
 *      A03 200/240/280px candidates, A04 frozen hash untouched, A07 physical shell >= +250c).
 *   5. KIZUNA_CREATOR_SANDBOX.html defaults to COMPOSITE_16_LAYER, wires attack_body_cycles[atkId][fi],
 *      and cache-busts with ?v=BARE_SHOULDERS_ATTACKS_V2.
 *
 * Also renders:
 *   public/assets/proofs/FROST_7_ATTACKS_BARE_SHOULDERS_COLD_REVIEW_PROOF.png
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
const LEGACY_PAULDRON_HASH_PREFIX = 'a12690b790ec';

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

// 2. Load runtimes
const calRaw = fs.readFileSync(path.join(ROOT, 'models/export/frost_3d_attack_calibration_runtime.json'), 'utf8');
const a03Raw = fs.readFileSync(path.join(ROOT, 'models/export/frost_a03_large_nova_runtime.json'), 'utf8');
const a07Raw = fs.readFileSync(path.join(ROOT, 'models/export/frost_a07_crystal_maiden_transformation_runtime.json'), 'utf8');

assert(!calRaw.includes(LEGACY_PAULDRON_HASH_PREFIX), 'Legacy pauldron hash found in frost_3d_attack_calibration_runtime.json');
assert(!a03Raw.includes(LEGACY_PAULDRON_HASH_PREFIX), 'Legacy pauldron hash found in frost_a03_large_nova_runtime.json');
assert(!a07Raw.includes(LEGACY_PAULDRON_HASH_PREFIX), 'Legacy pauldron hash found in frost_a07_crystal_maiden_transformation_runtime.json');

const cal = JSON.parse(calRaw);
const a01 = readJson('models/export/frost_a01_frost_bolt_runtime.json');
const a02 = readJson('models/export/frost_a02_orb_shatter_runtime.json');
const a03 = JSON.parse(a03Raw);
const a07 = JSON.parse(a07Raw);
const proj1 = readJson('models/export/frost_projectile_family1_runtime.json');
const proj2 = readJson('models/export/frost_projectile_family2_orb_runtime.json');
const frozenGolden = readJson('pipeline/regressions/frost_a01_a02_a04_a05_a06_frozen_golden.json');
const sandboxHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');

// 3. Verify all 7 attacks in attack_body_cycles
const ATTACK_IDS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];
assert(cal.body_authority_version === 'BARE_SHOULDERS_OPEN_NECKLINE_V2', `Expected V2 body authority, got ${cal.body_authority_version}`);
assert(cal.attack_body_cycles, 'Missing attack_body_cycles in calibration runtime');

const f5Hashes = new Map();
const f7Hashes = new Map();
const attackSummary = {};

for (const id of ATTACK_IDS) {
  const frames = cal.attack_body_cycles[id];
  assert(Array.isArray(frames) && frames.length === 16, `${id} does not have 16 frames`);

  const tip0 = frames[0].sockets?.STAFF_TIP?.pixel;
  assert(Array.isArray(tip0) && tip0.length === 2, `${id} missing STAFF_TIP socket`);
  assert(frames[0].sockets?.STAFF_CRYSTAL?.pixel, `${id} missing STAFF_CRYSTAL socket`);

  let maxTipDelta = 0;
  let maxBakedEnergy = 0;
  for (let fi = 0; fi < 16; fi++) {
    const f = frames[fi];
    assert(f.ascii?.cols === 108 && f.ascii?.rows === 60, `${id} F${fi} wrong grid dimensions`);
    const enCells = countOccupied(f.ascii.energy);
    if (enCells > maxBakedEnergy) maxBakedEnergy = enCells;
    const tip = f.sockets.STAFF_TIP.pixel;
    const d = Math.hypot(tip[0] - tip0[0], tip[1] - tip0[1]);
    if (d > maxTipDelta) maxTipDelta = d;
  }

  assert(maxBakedEnergy === 0, `${id} still has ${maxBakedEnergy} baked ghost SFX energy cells`);
  assert(maxTipDelta >= 12, `${id} STAFF_TIP motion too small (${maxTipDelta.toFixed(1)}px)`);

  f5Hashes.set(id, hashGrid(frames[5].ascii.body));
  f7Hashes.set(id, hashGrid(frames[7].ascii.body));
  attackSummary[id] = {
    frameCount: frames.length,
    f0Cells: countOccupied(frames[0].ascii.body),
    f6Cells: countOccupied(frames[6].ascii.body),
    maxStaffTipDisplacementPx: Number(maxTipDelta.toFixed(1)),
    bakedGhostSfxCells: maxBakedEnergy
  };
}

const uniqueF5 = new Set(f5Hashes.values()).size;
const uniqueF7 = new Set(f7Hashes.values()).size;
assert(uniqueF5 === 7, `Expected 7 distinct F5 silhouettes across A01-A07, got ${uniqueF5}`);
assert(uniqueF7 === 7, `Expected 7 distinct F7 silhouettes across A01-A07, got ${uniqueF7}`);

// 4. Contracts & Revision 3 scale/geometry verification
const a04 = readJson('models/export/frost_a04_beefy_barrier_runtime.json');
assert(proj1.hitbox?.collision_length_cells === 18 && proj1.hitbox?.collision_cross_section_cells === 8, 'A01 8x18 hitbox mismatch');
assert(proj2.frozen_visual_candidate?.orb_ascii_frame_hash?.startsWith('c5140ea0266049a4'), 'A02 carrier orb hash mismatch');
assert(proj2.shatter_aoe_contract?.candidates?.CANDIDATE_B_4_0D?.visual_outer_radius_cells === 128, 'A02 2x 4.0D (128c) candidate missing');
assert(a02.body_authority_version === 'BARE_SHOULDERS_OPEN_NECKLINE_V2', 'A02 runtime missing V2 body authority tag');
assert(a02.default_shatter_radius_px === 360, 'A02 2x 360px default shatter radius missing');
assert(a01.source_character_runtime_sha256 === sha256File('models/export/frost_3d_attack_calibration_runtime.json'), 'A01 source calibration sha mismatch');
assert(a03.candidate_ranges?.OPTION_1_400PX?.visual_outer_radius_px === 400, 'A03 2x 400px candidate missing');
assert(a03.candidate_ranges?.OPTION_2_480PX?.visual_outer_radius_px === 480, 'A03 2x 480px candidate missing');
assert(a03.candidate_ranges?.OPTION_3_560PX?.visual_outer_radius_px === 560, 'A03 2x 560px candidate missing');
assert(a03.body_authority_version === 'BARE_SHOULDERS_OPEN_NECKLINE_V2', 'A03 missing V2 body authority');

const a04Sha = sha256File('models/export/frost_a04_beefy_barrier_runtime.json');
assert(a04Sha === frozenGolden.frozen_attacks.A04_THREE_GAP_ICE_BARRIER.a04_runtime_sha256, 'A04 barrier SHA out of sync with golden manifest');
assert((a04.barrier_contract?.sandbox_wall_height_px_at_1x || 0) >= 180, 'A04 tall barrier height < 180px');
assert(a04.barrier_contract?.real_game_player_sprite_px === 64 && a04.barrier_contract?.real_game_boss_sprite_px === 88, 'A04 real-game player/boss scale missing');

const f6A07 = a07.transformation_frames[6];
assert(f6A07.iceberg_sculpture_active === true, 'A07 f6 iceberg_sculpture_active not true');
assert(a07.visual_centerline?.spine_col === 42 && a07.visual_centerline?.core_row === 31, 'A07 true spine centerline (col 42, row 31) missing');
assert((a07.visual_centerline?.shatter_aoe_radius_px || 0) >= 420, 'A07 wide shatter AoE radius < 420px');
assert(f6A07.metrics.added_silhouette_cells >= 1500, `A07 iceberg added silhouette cells < 1500 (${f6A07.metrics.added_silhouette_cells})`);
assert(f6A07.metrics.original_material_cells_traceable >= 650, 'A07 original material cells traceable < 650');
assert(a07.ownership_contract?.normal_frost_duplicate_visible === false, 'A07 duplicate normal Frost flag invalid');

// 5. Sandbox checks (all 7 Revision 4 features wired)
assert(sandboxHtml.includes("renderMode: 'COMPOSITE_16_LAYER'"), 'Sandbox default renderMode is not COMPOSITE_16_LAYER');
assert(sandboxHtml.includes('attack_body_cycles'), 'Sandbox does not wire attack_body_cycles');
assert(sandboxHtml.includes('?v=BARE_SHOULDERS_ATTACKS_V4'), 'Sandbox missing V4 cache-buster');
assert(sandboxHtml.includes('CANDIDATE_B_4_0D'), 'Sandbox missing A02 2x CANDIDATE_B_4_0D');
assert(sandboxHtml.includes('OPTION_2_480PX'), 'Sandbox missing A03 2x OPTION_2_480PX');
assert(sandboxHtml.includes('drawFrostA04BarrierPass'), 'Sandbox missing A04 depth-sorted tall barrier pass');
assert(sandboxHtml.includes('effBossH * 1.5'), 'Sandbox missing A05 1.5x boss-height storm clouds');
assert(sandboxHtml.includes('d2BlizzardShards'), 'Sandbox missing A05 Diablo 2 Blizzard falling icicle lances');
assert(sandboxHtml.includes('spikeFullH = effBossH'), 'Sandbox missing A06 1.0x boss-height spikes');
assert(sandboxHtml.includes('drawFrostA07IcebergFloorAura'), 'Sandbox missing A07 iceberg sculpture floor aura');
assert(sandboxHtml.includes('FROST_A07_ICEBERG_SHATTER_SLABS_X12_WIDE_AOE'), 'Sandbox missing A07 true-centerline 12-slab wide shatter');

console.log('PASS: ALL 7-ATTACK BARE-SHOULDERS V4 REVISION 4 COLD-REVIEW CHECKS SUCCEEDED.');
console.log(JSON.stringify({
  liveGameUntouched: true,
  uniqueF5Silhouettes: uniqueF5,
  uniqueF7Silhouettes: uniqueF7,
  a07Stage5Metrics: f6A07.metrics,
  attackSummary
}, null, 2));

// 6. Render 7-Attack Cold-Review Contact Sheet PNG
class FastMvgSheet {
  constructor(width, height, bg = '#04070d') {
    this.width = width;
    this.height = height;
    this.shapes = [`fill '${bg}' rectangle 0,0 ${width},${height}`];
    this.textBuckets = new Map();
  }
  rect(x, y, w, h, fill = null, stroke = null, strokeW = 1) {
    const cmds = [fill ? `fill '${fill}'` : `fill 'none'`, stroke ? `stroke '${stroke}' stroke-width ${strokeW}` : `stroke 'none'`, `rectangle ${Math.round(x)},${Math.round(y)} ${Math.round(x + w)},${Math.round(y + h)}`];
    this.shapes.push(cmds.join(' '));
  }
  ellipse(cx, cy, rx, ry, stroke = '#facc15', strokeW = 1.5, fill = 'none') {
    this.shapes.push(`fill '${fill}' stroke '${stroke}' stroke-width ${strokeW} ellipse ${Math.round(cx)},${Math.round(cy)} ${Math.round(rx)},${Math.round(ry)} 0,360`);
  }
  text(str, x, y, color = '#e2e8f0', fontSize = 11) {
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
      for (let c = 0; c < cols; c++) {
        const ch = isFlatG ? (g[r * cols + c] || ' ') : ((g[r] || '')[c] || ' ');
        if (ch === ' ') continue;
        const cIdx = Array.isArray(ci[0]) ? ci[r][c] : ci[ptr++];
        const color = p[cIdx] || '#38bdf8';
        this.text(ch, x0 + c * cellW, y0 + (r + 1) * cellH, color, fontSize);
      }
    }
  }
  savePng(outPath) {
    const lines = [`push graphic-context`, `viewbox 0 0 ${this.width} ${this.height}`, ...this.shapes, `font '${FONT_MONO}'`, `stroke 'none'`];
    for (const [key, cmds] of this.textBuckets.entries()) {
      const [sz, col] = key.split('|');
      lines.push(`font-size ${sz} fill '${col}'`, ...cmds);
    }
    lines.push(`pop graphic-context`);
    const mvgPath = `${outPath}.mvg`;
    fs.writeFileSync(mvgPath, lines.join('\n'));
    execFileSync('convert', ['-size', `${this.width}x${this.height}`, `mvg:${mvgPath}`, outPath]);
    fs.unlinkSync(mvgPath);
  }
}

const W = 1760, H = 1120;
const s = new FastMvgSheet(W, H);
s.rect(16, 14, W - 32, 54, '#071120', '#0ea5e9', 1.5);
s.text('KIZUNA FROST COLD-REVIEW CONTACT SHEET — ALL 7 ATTACKS REVISION 3 ON APPROVED V2 BARE-SHOULDERS BODY', 30, 36, '#f0f9ff', 14.5);
s.text(`VERDICT: 7/7 DISTINCT POSES | A01 CHARGE | A02 2X SHATTER (360px) | A03 2X NOVA (480px) | A04 PLAYER-H WALL | A05 1.5X CLOUDS | A06 1X SPIKES | A07 ICEBERG (+${f6A07.metrics.added_silhouette_cells}c)`, 30, 56, '#34d399', 10);

const cards = [
  { id: 'A01', title: 'A01 · FROST BOLT (F06 THRUST)', fi: 6, sub: 'Multi-stage energy accumulation -> 25% bolt (8x18c)' },
  { id: 'A02', title: 'A02 · ORB SHATTER (F05 HEAVE)', fi: 5, sub: '2x Shatter AoE (128c / 360px REC) | 8 blue shards' },
  { id: 'A03', title: 'A03 · FROST NOVA (F07 PLANT)', fi: 7, sub: '2x Floor Nova (400 / 480 REC / 560px) on ground' },
  { id: 'A04', title: 'A04 · 3-GAP BARRIER (F04 CHOP)', fi: 4, sub: 'Tall barrier (> real-game 64px player sprite height)' },
  { id: 'A05', title: 'A05 · BLIZZARD HAIL (F07 SKY)', fi: 7, sub: 'Volumetric storm clouds at 1.5x boss sprite height' },
  { id: 'A06', title: 'A06 · ICE SPIKE LINE (F06 LOW)', fi: 6, sub: '5 ground-erupting spikes at 1.0x boss sprite height' },
  { id: 'A07_BODY', title: 'A07 · ENCASEMENT BODY (F06)', fi: 6, sub: 'Ceremonial lock frozen inside iceberg sculpture' },
  { id: 'A07_SHELL', title: 'A07 · ICE SCULPTURE / ICEBERG (F06)', fi: 6, sub: `3-peak glacial iceberg (+${f6A07.metrics.added_silhouette_cells}c) -> shatters` }
];

cards.forEach((c, idx) => {
  const col = idx % 4;
  const row = Math.floor(idx / 4);
  const bx = 16 + col * 434;
  const by = 82 + row * 512;
  const isShell = c.id === 'A07_SHELL';
  s.rect(bx, by, 422, 498, '#070c16', isShell ? '#10b981' : '#1e293b', isShell ? 2.0 : 1.3);
  s.text(c.title, bx + 12, by + 22, isShell ? '#34d399' : '#7dd3fc', 11);

  const cw = 3.55, ch = 6.9;
  const ox = bx + 20, oy = by + 34;

  if (isShell) {
    s.drawPackedAscii(f6A07.ascii.body, ox, oy, cw, ch, 7);
  } else {
    const atkKey = c.id === 'A07_BODY' ? 'A07' : c.id;
    const fr = cal.attack_body_cycles[atkKey][c.fi];
    s.drawPackedAscii({ ...fr.ascii.body, cols: fr.ascii.cols, rows: fr.ascii.rows }, ox, oy, cw, ch, 7);
    const tip = fr.sockets.STAFF_TIP.pixel;
    const tx = ox + (tip[0] / (fr.ascii.cols * 4)) * (fr.ascii.cols * cw);
    const ty = oy + (tip[1] / (fr.ascii.rows * 6)) * (fr.ascii.rows * ch);
    s.ellipse(tx, ty, 5.5, 5.5, '#facc15', 1.6);
  }

  const statKey = c.id.startsWith('A07') ? 'A07' : c.id;
  const st = attackSummary[statKey];
  s.text(`Tip Motion: ${st.maxStaffTipDisplacementPx}px | Ghost SFX: ${st.bakedGhostSfxCells}c | V2 Body`, bx + 12, by + 468, '#6ee7b7', 9.5);
  s.text(c.sub, bx + 12, by + 486, '#bae6fd', 9.5);
});

const outPath = path.join(PROOFS_DIR, 'FROST_7_ATTACKS_BARE_SHOULDERS_COLD_REVIEW_PROOF.png');
s.savePng(outPath);
console.log('Rendered:', outPath);
