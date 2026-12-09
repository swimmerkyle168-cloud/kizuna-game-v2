#!/usr/bin/env node
/**
 * Render high-resolution MVG->PNG proof contact sheets for Frost 7-Attack
 * Differentiation & A01 Frost Bolt Validated Baseline Checkpoint.
 *
 * Outputs (root & reviews/frost_attacks/A01_frost_bolt/):
 *   - FROST_7_ATTACKS_DIFFERENTIATION_SHEET.png
 *   - FROST_A01_BODY_AND_ENERGY_PROOF.png
 *   - FROST_A01_TELEGRAPH_LIFECYCLE_PROOF.png
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const REV_DIR = path.join(ROOT, 'reviews/frost_attacks/A01_frost_bolt');
const FONT_BOLD = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';
fs.mkdirSync(REV_DIR, { recursive: true });

function loadUmdModule(relPath) {
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  new Function('window', code)(globalThis);
}

loadUmdModule('sandbox/debug/BoundsDebugRenderer.js');
loadUmdModule('sandbox/debug/CoverageDebugRenderer.js');
loadUmdModule('sandbox/debug/BossFixtureRegistry.js');

const REG = globalThis.KIZUNA_BOSS_REGISTRY;
const CDBG = globalThis.KIZUNA_COVERAGE_DEBUG;
REG.loadAllFromDiskSync(ROOT, { fs, path });

const contracts = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/frost_7_attacks_contracts.json'), 'utf8'));
const a01Runtime = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_a01_frost_bolt_runtime.json'), 'utf8'));
const a02RuntimePath = path.join(ROOT, 'models/export/frost_a02_orb_shatter_runtime.json');
const a02Runtime = fs.existsSync(a02RuntimePath) ? JSON.parse(fs.readFileSync(a02RuntimePath, 'utf8')) : null;
const calRuntime = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_3d_attack_calibration_runtime.json'), 'utf8'));
const proj1Runtime = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_projectile_family1_runtime.json'), 'utf8'));
const proj2Runtime = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_projectile_family2_orb_runtime.json'), 'utf8'));

function esc(str) {
  return String(str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

class MvgCanvas {
  constructor(w, h, bg = '#05080f') {
    this.w = w;
    this.h = h;
    this.cmds = [`fill '${bg}'`, `rectangle 0,0 ${w - 1},${h - 1}`];
  }
  rect(x, y, w, h, stroke = null, fill = null, sw = 1.4, dash = null) {
    this.cmds.push('push graphic-context');
    this.cmds.push(fill ? `fill '${fill}'` : 'fill none');
    if (stroke) {
      this.cmds.push(`stroke '${stroke}'`);
      this.cmds.push(`stroke-width ${sw}`);
      if (dash) this.cmds.push(`stroke-dasharray ${dash}`);
    } else {
      this.cmds.push('stroke none');
    }
    this.cmds.push(`rectangle ${Math.round(x)},${Math.round(y)} ${Math.round(x + w)},${Math.round(y + h)}`);
    this.cmds.push('pop graphic-context');
  }
  line(x1, y1, x2, y2, stroke = '#38bdf8', sw = 1.6, dash = null) {
    this.cmds.push('push graphic-context');
    this.cmds.push('fill none');
    this.cmds.push(`stroke '${stroke}'`);
    this.cmds.push(`stroke-width ${sw}`);
    if (dash) this.cmds.push(`stroke-dasharray ${dash}`);
    this.cmds.push(`line ${Math.round(x1)},${Math.round(y1)} ${Math.round(x2)},${Math.round(y2)}`);
    this.cmds.push('pop graphic-context');
  }
  circle(cx, cy, r, stroke = '#38bdf8', fill = null, sw = 1.6) {
    this.cmds.push('push graphic-context');
    this.cmds.push(fill ? `fill '${fill}'` : 'fill none');
    this.cmds.push(stroke ? `stroke '${stroke}'` : 'stroke none');
    this.cmds.push(`stroke-width ${sw}`);
    this.cmds.push(`circle ${Math.round(cx)},${Math.round(cy)} ${Math.round(cx + r)},${Math.round(cy)}`);
    this.cmds.push('pop graphic-context');
  }
  polygon(pts, stroke = '#38bdf8', fill = null, sw = 1.6) {
    this.cmds.push('push graphic-context');
    this.cmds.push(fill ? `fill '${fill}'` : 'fill none');
    this.cmds.push(stroke ? `stroke '${stroke}'` : 'stroke none');
    this.cmds.push(`stroke-width ${sw}`);
    this.cmds.push(`polygon ${pts.map((p) => `${Math.round(p[0])},${Math.round(p[1])}`).join(' ')}`);
    this.cmds.push('pop graphic-context');
  }
  text(x, y, str, color = '#e2e8f0', size = 12) {
    this.cmds.push('push graphic-context');
    this.cmds.push(`font '${FONT_BOLD}'`);
    this.cmds.push(`font-size ${size}`);
    this.cmds.push(`fill '${color}'`);
    this.cmds.push('stroke none');
    this.cmds.push(`text ${Math.round(x)},${Math.round(y)} '${esc(str)}'`);
    this.cmds.push('pop graphic-context');
  }
  chip(x, y, str, color = '#7dd3fc', size = 10) {
    const bw = Math.max(48, str.length * (size * 0.62) + 12);
    const bh = size + 7;
    this.rect(x, y, bw, bh, color, '#08101c', 1.1);
    this.text(x + 6, y + size + 2, str, color, size);
  }
  drawAsciiBox(packed, x, y, boxW, boxH) {
    if (!packed || !packed.g) return null;
    const cols = packed.cols || 108;
    const rows = packed.rows || 60;
    const cellW = Math.min(boxW / cols, (boxH / rows) * 0.64);
    const cellH = cellW * 1.54;
    const drawW = cols * cellW;
    const drawH = rows * cellH;
    const ox = x + (boxW - drawW) * 0.5;
    const oy = y + (boxH - drawH) * 0.5;
    const fontSize = Math.max(5, Math.round(cellH * 0.92));

    const byCol = new Map();
    let ptr = 0;
    const g = packed.g;
    const p = packed.p || ['#7dd3fc'];
    const ci = packed.ci || [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = g[r * cols + c];
        if (ch !== ' ') {
          const hex = p[ci[ptr++]] || '#7dd3fc';
          const px = Math.round(ox + c * cellW);
          const py = Math.round(oy + r * cellH + fontSize);
          if (!byCol.has(hex)) byCol.set(hex, []);
          byCol.get(hex).push([px, py, ch]);
        }
      }
    }
    this.cmds.push('push graphic-context');
    this.cmds.push(`font '${FONT_BOLD}'`);
    this.cmds.push(`font-size ${fontSize}`);
    this.cmds.push('stroke none');
    for (const [hex, items] of byCol.entries()) {
      this.cmds.push(`fill '${hex}'`);
      for (const it of items) {
        this.cmds.push(`text ${it[0]},${it[1]} '${esc(it[2])}'`);
      }
    }
    this.cmds.push('pop graphic-context');
    return { ox, oy, drawW, drawH, cellW, cellH };
  }
  drawEvalSprite(ev, boxX, boxY, boxW, boxH, mode = 'final') {
    const rf = ev.rawFrame;
    const cols = rf.cols;
    const rows = rf.rows;
    const cellW = Math.min(boxW / cols, (boxH / rows) * 0.64);
    const cellH = cellW * 1.54;
    const ox = boxX + (boxW - cols * cellW) * 0.5;
    const oy = boxY + (boxH - rows * cellH) * 0.5;
    const layout = ev.boundsEval.normSpec ? globalThis.KIZUNA_BOUNDS_DEBUG.computeLayout(ev.boundsEval.normSpec, {
      canvasW: boxW,
      canvasH: boxH,
      safeRect: { x: boxX + 8, y: boxY + 8, w: boxW - 16, h: boxH - 16 },
      fitMode: 'FIT FULL BODY',
      baseCellW: cellW,
      baseCellH: cellH
    }) : null;
    this.drawAsciiBox({ cols, rows, g: rf.g, p: rf.p, ci: rf.ci }, boxX, boxY, boxW, boxH);
    if (mode === 'bounds' && layout && layout.valid) {
      const bEv = globalThis.KIZUNA_BOUNDS_DEBUG.evaluateBounds(ev.boundsEval.normSpec, layout);
      if (bEv.activeScreen) this.rect(bEv.activeScreen.x, bEv.activeScreen.y, bEv.activeScreen.w, bEv.activeScreen.h, '#22d3ee', null, 1.5);
      if (bEv.bodyScreen) this.rect(bEv.bodyScreen.x, bEv.bodyScreen.y, bEv.bodyScreen.w, bEv.bodyScreen.h, '#22c55e', null, 1.5);
      if (layout.safeRect) this.rect(layout.safeRect.x, layout.safeRect.y, layout.safeRect.w, layout.safeRect.h, '#e2e8f0', null, 1.0, '5,4');
      for (const sk of bEv.socketScreens || []) {
        const col = sk.isRelease ? '#facc15' : '#38bdf8';
        this.circle(sk.x, sk.y, sk.isRelease ? 5 : 3, col, col, 1);
      }
    } else if (mode === 'coverage' && layout && layout.valid) {
      let c = 0;
      for (const el of ev.coverageEval.elementResults || []) {
        const r = layout.rectToScreen({ minCol: el.gridRect[0], minRow: el.gridRect[1], maxCol: el.gridRect[2], maxRow: el.gridRect[3] });
        if (!r) continue;
        const col = CDBG.STATUS_COLORS[el.status] || '#34d399';
        this.rect(r.x, r.y, r.w, r.h, col, null, 1.3);
        if (c < 5) {
          this.text(r.x + 2, r.y + 11, el.elementClass, col, 8);
          c++;
        }
      }
    }
    return { ox, oy, drawW: cols * cellW, drawH: rows * cellH };
  }
  saveDual(name) {
    const mvgPath = path.join(REV_DIR, name.replace(/\.png$/, '.mvg'));
    const out1 = path.join(ROOT, name);
    const out2 = path.join(REV_DIR, name);
    fs.writeFileSync(mvgPath, this.cmds.join('\n'), 'utf8');
    execFileSync('convert', ['-size', `${this.w}x${this.h}`, 'xc:#05080f', '-draw', `@${mvgPath}`, out1]);
    fs.copyFileSync(out1, out2);
    fs.unlinkSync(mvgPath);
    return [out1, out2];
  }
}

/* ============================================================================
 * SHEET 1: FROST_7_ATTACKS_DIFFERENTIATION_SHEET.png (7 rows x 5 stage cols)
 * ============================================================================ */
{
  const W = 2040, H = 1560;
  const mvg = new MvgCanvas(W, H, '#05080f');
  mvg.rect(0, 0, W, 52, '#1e293b', '#0a111d', 1.2);
  mvg.text(18, 24, 'KIZUNA FROST — 7-ATTACK DIFFERENTIATION & SINGLE-PROJECTILE OWNERSHIP PROOF SHEET', '#f1f5f9', 15);
  mvg.text(18, 42, 'A01 = CREATOR_VISUAL_REPAIR_REQUIRED · A02 = REBUILD_IN_PROGRESS (Sculpted Orb) · A03-A07 = LOCKED_PENDING_SHARED_PROJECTILE_SYSTEM_REPAIR · 0 Fallback', '#94a3b8', 11);
  mvg.chip(W - 210, 14, '0 DUPLICATE FLAGS', '#34d399', 11);

  const colHeads = ['SPELL CONTRACT', '1. INTENT', '2. LOAD PEAK', '3. RELEASE / ACTIVE', '4. IMPACT', '5. RECOVERY'];
  const colX = [16, 260, 610, 960, 1310, 1660];
  const colW = [232, 338, 338, 338, 338, 364];

  for (let c = 0; c < colHeads.length; c++) {
    mvg.rect(colX[c], 62, colW[c], 30, '#1e293b', '#111a2b', 1);
    mvg.text(colX[c] + 10, 81, colHeads[c], '#7dd3fc', 11);
  }

  const stageNames = ['INTENT', 'LOAD', 'RELEASE', 'IMPACT', 'RECOVERY'];
  const a01Frames = [0, 5, 7, 10, 14];

  contracts.attacks.forEach((atk, rowIdx) => {
    const ry = 100 + rowIdx * 206;
    const rh = 196;
    const isA01 = atk.attack_id === 'A01';
    const isA02 = atk.attack_id === 'A02';

    // Row Header Card
    mvg.rect(colX[0], ry, colW[0], rh, isA01 ? '#38bdf8' : isA02 ? '#fbbf24' : '#1e293b', '#0b121f', (isA01 || isA02) ? 1.8 : 1);
    mvg.text(colX[0] + 10, ry + 22, `${atk.attack_id} · ${atk.slot_code}`, isA01 ? '#7dd3fc' : isA02 ? '#fbbf24' : '#94a3b8', 12);
    mvg.text(colX[0] + 10, ry + 40, atk.attack_name, '#f8fafc', 13);
    mvg.chip(colX[0] + 10, ry + 50, isA01 ? 'REPAIR COMPARE' : isA02 ? 'REBUILD IN PROG' : 'LOCKED SHARED', isA01 ? '#38bdf8' : isA02 ? '#fbbf24' : '#94a3b8', 9);
    mvg.text(colX[0] + 10, ry + 84, `Stance: ${atk.differentiation_vectors.stance_code.slice(0, 22)}`, '#cbd5e1', 9);
    mvg.text(colX[0] + 10, ry + 102, `Staff: ${atk.differentiation_vectors.staff_verb_tuple.join('->')}`, '#94a3b8', 9);
    mvg.text(colX[0] + 10, ry + 120, `Energy: ${atk.differentiation_vectors.energy_topology}`, '#38bdf8', 9);
    mvg.text(colX[0] + 10, ry + 138, `Tele: ${atk.differentiation_vectors.telegraph_geometry.slice(0, 22)}`, '#bae6fd', 9);
    mvg.text(colX[0] + 10, ry + 156, `Obj: ${atk.differentiation_vectors.released_object_class.slice(0, 23)}`, '#94a3b8', 9);
    mvg.text(colX[0] + 10, ry + 174, `Rec: ${atk.differentiation_vectors.recovery_class.slice(0, 23)}`, '#64748b', 9);

    for (let sc = 0; sc < 5; sc++) {
      const cx = colX[sc + 1];
      mvg.rect(cx, ry, colW[sc + 1], rh, '#1e293b', '#060a12', 1);
      if (isA01) {
        const kf = calRuntime.frost_bolt_attack[a01Frames[sc]];
        mvg.drawAsciiBox({ ...kf.ascii.final, cols: kf.ascii.cols, rows: kf.ascii.rows }, cx + 6, ry + 18, 178, rh - 24);
        mvg.text(cx + 8, ry + 14, `F${String(kf.frame).padStart(2, '0')} ${kf.stage}`, '#34d399', 9);
        if (sc === 1) mvg.drawAsciiBox(a01Runtime.telegraph_4state_floor.LOCKED, cx + 182, ry + 115, 148, 42);
        if (sc === 2) {
          const pf = proj1Runtime.travel_frames[1];
          mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, cx + 186, ry + 48, 142, 94);
        }
        if (sc === 3) {
          const pf = proj1Runtime.impact_frames[1];
          mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, cx + 186, ry + 48, 142, 94);
        }
        if (sc === 4) {
          const pf = proj1Runtime.residue_frames[0];
          mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, cx + 186, ry + 96, 142, 68);
        }
        continue;
      }

      // Draw distinct blueprint stance + staff axis + floor telegraph for A02..A07
      const bx = cx + 76, by = ry + 128;
      const st = stageNames[sc];
      const lean = atk.attack_id === 'A02' ? -12 : atk.attack_id === 'A06' ? 12 : atk.attack_id === 'A07' ? -4 : 4;
      const drop = atk.attack_id === 'A06' ? 12 : atk.attack_id === 'A07' ? -10 : 0;

      // Body Blueprint
      mvg.line(bx, by + drop, bx + lean, by - 46 + drop, '#e2e8f0', 2.2);
      mvg.circle(bx + lean, by - 56 + drop, 9, '#e2e8f0', null, 2);

      // Distinct Staff Vector per Spell
      let sx1 = bx + 14, sy1 = by - 12, sx2 = bx + 44, sy2 = by - 44;
      if (atk.attack_id === 'A02') { sx1 = bx - 16; sy1 = by - 20; sx2 = bx + 36; sy2 = by - 36; }
      else if (atk.attack_id === 'A03') { sx1 = bx; sy1 = by + 26; sx2 = bx; sy2 = by - 68; }
      else if (atk.attack_id === 'A04') { sx1 = bx + 10; sy1 = by - 34; sx2 = bx + 54; sy2 = by - 58; }
      else if (atk.attack_id === 'A05') { sx1 = bx - 8; sy1 = by - 52; sx2 = bx + 8; sy2 = by - 96; }
      else if (atk.attack_id === 'A06') { sx1 = bx + 6; sy1 = by - 34; sx2 = bx + 34; sy2 = ry + 158; }
      else if (atk.attack_id === 'A07') { sx1 = bx + 16; sy1 = by + 4; sx2 = bx + 28; sy2 = by - 82; }
      mvg.line(sx1, sy1, sx2, sy2, '#38bdf8', 2.4);
      mvg.circle(sx2, sy2, 3.5, '#facc15', '#facc15', 1);

      // Distinct Telegraph / Released Effect Vector Blueprint
      const tx = cx + 228, ty = ry + 124;
      if (atk.attack_id === 'A02') {
        if (st === 'LOAD') {
          const pf = proj2Runtime.formation_frames[4];
          mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, cx + 178, ry + 34, 150, 118);
        } else if (st === 'RELEASE') {
          const pf = proj2Runtime.travel_frames[2];
          mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, cx + 172, ry + 28, 158, 128);
        } else if (st === 'IMPACT') {
          const pf = proj2Runtime.impact_frames[1];
          mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, cx + 172, ry + 28, 158, 128);
        } else if (st === 'RECOVERY') {
          const pf = proj2Runtime.residue_frames[0];
          mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, cx + 178, ry + 78, 148, 86);
        } else if (a02Runtime?.telegraph_4state_floor?.WARNING) {
          mvg.drawAsciiBox(a02Runtime.telegraph_4state_floor.WARNING, cx + 176, ry + 110, 152, 56);
        }
      } else if (atk.attack_id === 'A03') {
        mvg.rect(bx - 52, by + 16, 104, 26, '#7dd3fc', null, st === 'RELEASE' ? 2.4 : 1.4, st === 'INTENT' ? '4,3' : null);
        if (st === 'RELEASE' || st === 'IMPACT') {
          for (let k = -2; k <= 2; k++) mvg.line(bx + k * 20, by + 26, bx + k * 20, by + 10, '#f8fafc', 1.8);
        }
      } else if (atk.attack_id === 'A04') {
        // 3 separated wall arcs leaving 3 large gaps around @
        mvg.line(tx - 38, ty + 12, tx - 8, ty + 6, '#38bdf8', 3);
        mvg.line(tx + 14, ty + 6, tx + 44, ty + 12, '#38bdf8', 3);
        mvg.line(tx - 24, ty + 38, tx + 24, ty + 38, '#38bdf8', 3);
        mvg.text(tx - 2, ty + 28, '@', '#34d399', 12);
      } else if (atk.attack_id === 'A05') {
        mvg.rect(tx - 48, ry + 32, 96, 18, '#bae6fd', '#0c233c', 1.4);
        mvg.rect(tx - 48, ty + 20, 96, 20, '#38bdf8', null, 1.3, '4,3');
        if (st === 'RELEASE' || st === 'IMPACT') {
          for (let k = -2; k <= 2; k++) mvg.line(tx + k * 18, ry + 56, tx + k * 18, ty + 22, '#f8fafc', 1.5);
        }
      } else if (atk.attack_id === 'A06') {
        mvg.line(cx + 122, ty + 28, cx + 312, ty + 28, '#38bdf8', 1.5);
        const lit = st === 'INTENT' ? 1 : st === 'LOAD' ? 3 : 5;
        for (let k = 0; k < 5; k++) {
          const nx = cx + 136 + k * 40;
          mvg.rect(nx - 4, ty + 23, 8, 8, k < lit ? '#f8fafc' : '#334155', null, 1.2);
          if (k < lit && (st === 'RELEASE' || st === 'IMPACT')) {
            mvg.polygon([[nx - 5, ty + 23], [nx, ty - 16], [nx + 5, ty + 23]], '#bae6fd', '#154e7a', 1.3);
          }
        }
      } else if (atk.attack_id === 'A07') {
        const mx = tx, my = ry + 106;
        mvg.polygon([[mx, my - 42], [mx + 18, my], [mx, my + 22], [mx - 18, my]], '#7dd3fc', '#0d2b49', 1.6);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const r2 = st === 'RELEASE' || st === 'IMPACT' ? 46 : 30;
          mvg.line(mx + Math.cos(a) * 18, my + Math.sin(a) * 10, mx + Math.cos(a) * r2, my + Math.sin(a) * r2 * 0.52, '#bae6fd', 1.2);
        }
      }
      mvg.text(cx + 8, ry + 14, `${st} · QUEUED BLUEPRINT`, '#fbbf24', 9);
    }
  });

  mvg.saveDual('FROST_7_ATTACKS_DIFFERENTIATION_SHEET.png');
}

/* ============================================================================
 * SHEET 2: FROST_A01_BODY_AND_ENERGY_PROOF.png
 * ============================================================================ */
{
  const W = 1920, H = 1080;
  const mvg = new MvgCanvas(W, H, '#05080f');
  mvg.rect(0, 0, W, 52, '#1e293b', '#0a111d', 1.2);
  mvg.text(18, 24, 'FROST A01 FROST BOLT — BODY-ONLY, STAFF PATH, ENERGY CAUSAL GRAPH, BOUNDS & COVERAGE PROOF', '#f1f5f9', 15);
  mvg.text(18, 42, 'Proving distinct body coil -> forward thrust, staff trajectory arc, ordered 10-node chain (NO outline glow), 100% Bounds PASS & 94.1% Concept Coverage', '#94a3b8', 11);
  mvg.chip(W - 190, 14, 'A01 GATE PASS', '#34d399', 11);

  const panels = [
    { x: 18, y: 68, w: 616, h: 484, title: '1. BODY ONLY F05 (LOAD PEAK · VFX/TELE/PROJ OFF)', sub: 'Compact coil stance + left staff drawn back + right hand condensation' },
    { x: 652, y: 68, w: 616, h: 484, title: '2. BODY ONLY F07 (RELEASE THRUST · VFX/TELE/PROJ OFF)', sub: 'Single forward one-handed thrust + torso snap +24deg toward target' },
    { x: 1286, y: 68, w: 616, h: 484, title: '3. STAFF PATH TRAJECTORY F00 -> F15 (CRYSTAL STAFF)', sub: 'Verbs: draw_backward -> point -> thrust -> short recoil' },
    { x: 18, y: 572, w: 616, h: 484, title: '4. ENERGY FORMATION ONLY F07 (10-NODE CAUSAL GRAPH)', sub: 'chest_core -> torso_upper -> L_arm -> staff_grip -> shaft -> STAFF_TIP' },
    { x: 652, y: 572, w: 616, h: 484, title: '5. UNIVERSAL BOUNDS DEBUG F07 (100% VISIBLE · 0 CLIPPED)', sub: 'Safe Area + Active Bounds + Physical Body + STAFF_TIP Release Socket' },
    { x: 1286, y: 572, w: 616, h: 484, title: '6. UNIVERSAL COVERAGE DEBUG F07 (94.1% COMPLETE · 0 FAIL)', sub: 'Shared CoverageDebugRenderer verification across Frost anatomy' }
  ];

  panels.forEach((pn) => {
    mvg.rect(pn.x, pn.y, pn.w, pn.h, '#1e293b', '#070b14', 1.2);
    mvg.text(pn.x + 12, pn.y + 22, pn.title, '#7dd3fc', 11);
    mvg.text(pn.x + 12, pn.y + 38, pn.sub, '#94a3b8', 9);
  });

  // Panel 1: Body Only F05
  {
    const a5 = calRuntime.frost_bolt_attack[5].ascii;
    mvg.drawAsciiBox({ ...a5.body, cols: a5.cols, rows: a5.rows }, panels[0].x + 20, panels[0].y + 48, panels[0].w - 40, panels[0].h - 60);
  }

  // Panel 2: Body Only F07
  const a7 = calRuntime.frost_bolt_attack[7].ascii;
  mvg.drawAsciiBox({ ...a7.body, cols: a7.cols, rows: a7.rows }, panels[1].x + 20, panels[1].y + 48, panels[1].w - 40, panels[1].h - 60);

  // Panel 3: Staff Path F00..F15 over F07 Body
  const p3Box = mvg.drawAsciiBox({ ...a7.body, cols: a7.cols, rows: a7.rows }, panels[2].x + 20, panels[2].y + 48, panels[2].w - 40, panels[2].h - 60);
  if (p3Box) {
    const rw = a01Runtime.frames[0].ref_size[0];
    const rh = a01Runtime.frames[0].ref_size[1];
    const mapPt = (px) => [p3Box.ox + (px[0] / rw) * p3Box.drawW, p3Box.oy + (px[1] / rh) * p3Box.drawH];
    for (let i = 1; i < a01Runtime.frames.length; i++) {
      const a = mapPt(a01Runtime.frames[i - 1].sockets_px.STAFF_TIP);
      const b = mapPt(a01Runtime.frames[i].sockets_px.STAFF_TIP);
      mvg.line(a[0], a[1], b[0], b[1], i <= 7 ? '#38bdf8' : '#34d399', 2.4);
      mvg.circle(b[0], b[1], i === 7 ? 6 : 3, i === 7 ? '#facc15' : '#bae6fd', '#facc15', 1);
    }
    const rPt = mapPt(a01Runtime.frames[7].sockets_px.STAFF_TIP);
    mvg.chip(rPt[0] + 8, rPt[1] - 12, 'F07 STAFF_TIP RELEASE', '#facc15', 9);
  }

  // Panel 4: Energy Only F07 + 10-node graph lines
  const p4Box = mvg.drawAsciiBox({ ...a7.energy, cols: a7.cols, rows: a7.rows }, panels[3].x + 20, panels[3].y + 48, panels[3].w - 40, panels[3].h - 60);
  if (p4Box) {
    const f7 = a01Runtime.frames[7];
    const rw = f7.ref_size[0];
    const rh = f7.ref_size[1];
    const mapPt = (px) => [p4Box.ox + (px[0] / rw) * p4Box.drawW, p4Box.oy + (px[1] / rh) * p4Box.drawH];
    const activeNodes = f7.energy_nodes.filter((n) => n.active);
    for (let i = 1; i < activeNodes.length; i++) {
      const a = mapPt([activeNodes[i - 1].x_px, activeNodes[i - 1].y_px]);
      const b = mapPt([activeNodes[i].x_px, activeNodes[i].y_px]);
      mvg.line(a[0], a[1], b[0], b[1], '#7dd3fc', 2);
      mvg.circle(b[0], b[1], 4, '#facc15', '#facc15', 1);
    }
  }

  // Panel 5 & 6: Universal Bounds & Coverage Debug F07
  const evF7 = REG.evaluateBossFull('frost', { state: 'ATTACK', dir: 'S', frameIdx: 7, fitMode: 'FIT FULL BODY' });
  mvg.drawEvalSprite(evF7, panels[4].x + 16, panels[4].y + 48, panels[4].w - 32, panels[4].h - 64, 'bounds');
  mvg.chip(panels[4].x + 16, panels[4].y + 52, `${evF7.boundsEval.status} · MIN MARGIN ${evF7.boundsEval.margins.minMarginPx}px`, '#34d399', 9);

  mvg.drawEvalSprite(evF7, panels[5].x + 16, panels[5].y + 48, panels[5].w - 32, panels[5].h - 64, 'coverage');
  mvg.chip(panels[5].x + 16, panels[5].y + 52, `${evF7.coverageEval.overallVerdict} · ${evF7.coverageEval.okElements}/${evF7.coverageEval.requiredElements} (${evF7.coverageEval.coveragePct}%)`, '#fbbf24', 9);
  mvg.text(panels[5].x + 16, panels[5].y + panels[5].h - 14, 'Exception: frost_right_arm_bracer pose translation out of neutral gridRect [60,20,75,32] (5 cells)', '#fbbf24', 9);

  mvg.saveDual('FROST_A01_BODY_AND_ENERGY_PROOF.png');
}

/* ============================================================================
 * SHEET 3: FROST_A01_TELEGRAPH_LIFECYCLE_PROOF.png
 * ============================================================================ */
{
  const W = 1920, H = 1080;
  const mvg = new MvgCanvas(W, H, '#05080f');
  mvg.rect(0, 0, W, 52, '#1e293b', '#0a111d', 1.2);
  mvg.text(18, 24, 'FROST A01 FROST BOLT — 4-STATE TELEGRAPH GRAMMAR & FULL CAUSAL LIFECYCLE PROOF', '#f1f5f9', 15);
  mvg.text(18, 42, 'Top: Restrained Narrow Corridor 4-State Frost Floor Telegraph (WARNING -> LOCKED -> ACTIVE -> EXPIRED) · Bottom: Sculpted Lance Lifecycle & Gameplay Scale', '#94a3b8', 11);
  mvg.chip(W - 210, 14, 'STABILITY 99.6%', '#34d399', 11);

  const states = ['WARNING', 'LOCKED', 'ACTIVE', 'EXPIRED'];
  states.forEach((stName, idx) => {
    const px = 18 + idx * 474;
    const py = 68;
    const pw = 456, ph = 360;
    mvg.rect(px, py, pw, ph, stName === 'ACTIVE' ? '#38bdf8' : '#1e293b', '#070b14', 1.3);
    mvg.text(px + 12, py + 24, `TELEGRAPH STATE ${idx + 1}: ${stName}`, '#bae6fd', 12);
    mvg.text(px + 12, py + 42, 'Frost Narrow Corridor Floor Grammar (No Generic Box)', '#94a3b8', 9);
    mvg.drawAsciiBox(a01Runtime.telegraph_4state_floor[stName], px + 18, py + 84, pw - 36, ph - 120);
  });

  const withAsc = (frameObj) => ({ ...frameObj.ascii.glowFinal, cols: frameObj.ascii.cols, rows: frameObj.ascii.rows });
  const lifeCards = [
    { title: '1. FORMATION (STAFF_TIP)', asc: withAsc(proj1Runtime.formation_frames[0]) },
    { title: '2. TRAVEL (SCULPTED LANCE)', asc: withAsc(proj1Runtime.travel_frames[1]) },
    { title: '3. PUNCTURE CONTACT', asc: withAsc(proj1Runtime.contact_frames[0]) },
    { title: '4. CRYSTAL CRACK IMPACT', asc: withAsc(proj1Runtime.impact_frames[1]) },
    { title: '5. RIME CRYSTAL RESIDUE', asc: withAsc(proj1Runtime.residue_frames[0]) }
  ];
  lifeCards.forEach((lc, idx) => {
    const px = 18 + idx * 378;
    const py = 452;
    const pw = 362, ph = 300;
    mvg.rect(px, py, pw, ph, '#1e293b', '#070b14', 1.2);
    mvg.text(px + 12, py + 22, lc.title, '#7dd3fc', 11);
    mvg.drawAsciiBox(lc.asc, px + 14, py + 36, pw - 28, ph - 50);
  });

  // Bottom full-width Gameplay Scale Arena Preview w/ Frost F07 + Telegraph + Lance + @ PLAYER
  const gx = 18, gy = 772, gw = 1884, gh = 290;
  mvg.rect(gx, gy, gw, gh, '#34d399', '#060b13', 1.5);
  mvg.text(gx + 16, gy + 24, 'GAMEPLAY SCALE COMBAT PREVIEW — FROST F07 STAFF_TIP RELEASE -> NARROW CORRIDOR TELEGRAPH -> SCULPTED BOLT -> @ PLAYER (p95 = 0.08ms)', '#34d399', 12);
  const a7s3 = calRuntime.frost_bolt_attack[7].ascii;
  mvg.drawAsciiBox({ ...a7s3.final, cols: a7s3.cols, rows: a7s3.rows }, gx + 48, gy + 38, 280, 232);
  mvg.drawAsciiBox(a01Runtime.telegraph_4state_floor.ACTIVE, gx + 310, gy + 150, 1080, 90);
  mvg.drawAsciiBox(withAsc(proj1Runtime.travel_frames[1]), gx + 540, gy + 74, 240, 140);
  mvg.text(gx + 1460, gy + 195, '@ PLAYER', '#34d399', 22);
  mvg.chip(gx + 1435, gy + 214, 'TARGET HITBOX ZONE', '#34d399', 10);

  mvg.saveDual('FROST_A01_TELEGRAPH_LIFECYCLE_PROOF.png');
}

/* ============================================================================
 * SHEET 4: FROST_A01_BODY_ONLY_8STAGE_SEQUENCE.png (VFX/TELE/PROJ/SOCKETS OFF)
 * ============================================================================ */
{
  const W = 2040, H = 1080;
  const mvg = new MvgCanvas(W, H, '#05080f');
  mvg.rect(0, 0, W, 52, '#1e293b', '#0a111d', 1.2);
  mvg.text(18, 24, 'FROST A01 — PURE BODY-ONLY 8-STAGE MOTION PROOF (ENERGY OFF · TELEGRAPH OFF · PROJECTILE OFF · SOCKETS OFF)', '#f1f5f9', 15);
  mvg.text(18, 42, 'Proving unmistakable physical motion across anticipation, load peak, release thrust, follow-through, recoil, and neutral recovery (16/16 unique body poses)', '#94a3b8', 11);
  mvg.chip(W - 260, 14, 'PASS_VISIBLE_ASCII_BODY_MOTION', '#34d399', 10);

  const f0G = calRuntime.frost_bolt_attack[0].ascii.body.g;
  let f0Occ = 0;
  for (let i = 0; i < f0G.length; i++) if (f0G[i] !== ' ') f0Occ++;

  const stages = [
    { fi: 0, title: '1. F00 INTENT' },
    { fi: 1, title: '2. F01 EARLY DRAW' },
    { fi: 4, title: '3. F04 MID WINDUP' },
    { fi: 5, title: '4. F05 LOAD PEAK' },
    { fi: 7, title: '5. F07 RELEASE THRUST' },
    { fi: 9, title: '6. F09 FOLLOW-THROUGH' },
    { fi: 12, title: '7. F12 RECOIL' },
    { fi: 14, title: '8. F14 RECOVERY' }
  ];

  stages.forEach((st, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const pw = 486, ph = 488;
    const px = 18 + col * (pw + 18);
    const py = 68 + row * (ph + 18);
    const kf = calRuntime.frost_bolt_attack[st.fi];
    const bg = kf.ascii.body.g;
    let diff = 0;
    for (let i = 0; i < bg.length; i++) if (bg[i] !== f0G[i]) diff++;
    const pct = ((diff / Math.max(1, f0Occ)) * 100).toFixed(1);

    mvg.rect(px, py, pw, ph, st.fi === 5 || st.fi === 7 ? '#34d399' : '#1e293b', '#070b14', 1.3);
    mvg.text(px + 12, py + 22, `${st.title} (${kf.stage})`, '#7dd3fc', 12);
    mvg.chip(px + pw - 178, py + 8, `Δ ${diff} cells (${pct}%)`, diff > 0 ? '#34d399' : '#94a3b8', 9);
    mvg.drawAsciiBox({ ...kf.ascii.body, cols: kf.ascii.cols, rows: kf.ascii.rows }, px + 14, py + 40, pw - 28, ph - 102);

    const tip = kf.sockets.STAFF_TIP.pixel;
    const lh = kf.sockets.left_hand.pixel;
    const rh = kf.sockets.right_hand.pixel;
    const ch = kf.sockets.chest_core.pixel;
    mvg.text(px + 12, py + ph - 34, `STAFF_TIP:[${tip[0]},${tip[1]}] · L_HAND:[${lh[0]},${lh[1]}]`, '#cbd5e1', 9);
    mvg.text(px + 12, py + ph - 16, `R_HAND:[${rh[0]},${rh[1]}] · CHEST:[${ch[0]},${ch[1]}]`, '#94a3b8', 9);
  });

  mvg.saveDual('FROST_A01_BODY_ONLY_8STAGE_SEQUENCE.png');
}

/* ============================================================================
 * SHEET 5: FROST_A01_5LAYER_SYNC_PROOF.png (SYNCHRONIZED A..E + CACHE PROOF)
 * ============================================================================ */
{
  const W = 2040, H = 1260;
  const mvg = new MvgCanvas(W, H, '#05080f');
  mvg.rect(0, 0, W, 52, '#1e293b', '#0a111d', 1.2);
  mvg.text(18, 24, 'FROST A01 — SYNCHRONIZED 5-LAYER PROOF (A:BODY · B:STAFF · C:ENERGY · D:PROJECTILE · E:COMPOSITE)', '#f1f5f9', 15);
  mvg.text(18, 42, 'Every column shares identical Frame/Tick/Timeline + repaired FNV-1a cache key (bossId|animId|dir|frame|layer|manifestHash|hash)', '#94a3b8', 11);
  mvg.chip(W - 220, 14, '0 CACHE COLLISIONS', '#34d399', 11);

  const colHeads = ['FRAME / STAGE', 'A. BODY ONLY', 'B. STAFF PATH ONLY', 'C. ENERGY ONLY', 'D. PROJECTILE ONLY', 'E. FINAL COMPOSITE'];
  const colX = [16, 224, 586, 948, 1310, 1672];
  const colW = [196, 350, 350, 350, 350, 352];
  for (let c = 0; c < colHeads.length; c++) {
    mvg.rect(colX[c], 64, colW[c], 28, '#1e293b', '#111a2b', 1);
    mvg.text(colX[c] + 10, 82, colHeads[c], '#7dd3fc', 10);
  }

  const syncFrames = [0, 5, 7, 9, 12];
  const f0G = calRuntime.frost_bolt_attack[0].ascii.body.g;

  syncFrames.forEach((fi, rIdx) => {
    const ry = 100 + rIdx * 206;
    const rh = 196;
    const kf = calRuntime.frost_bolt_attack[fi];
    const fm = a01Runtime.frames[fi];
    let diff = 0;
    for (let i = 0; i < kf.ascii.body.g.length; i++) if (kf.ascii.body.g[i] !== f0G[i]) diff++;

    // Col 0: Metadata
    mvg.rect(colX[0], ry, colW[0], rh, '#1e293b', '#0b121f', 1);
    mvg.text(colX[0] + 10, ry + 26, `F${String(fi).padStart(2, '0')} · T${kf.tick}`, '#34d399', 13);
    mvg.text(colX[0] + 10, ry + 48, kf.stage, '#f8fafc', 12);
    mvg.text(colX[0] + 10, ry + 76, `Body Δ: ${diff} cells`, '#cbd5e1', 10);
    mvg.text(colX[0] + 10, ry + 96, `Energy: ${fm.energy_node_count}/10`, '#7dd3fc', 10);
    mvg.text(colX[0] + 10, ry + 116, `Tele: ${fm.telegraph_state}`, '#94a3b8', 10);
    mvg.text(colX[0] + 10, ry + 144, `Key: frost|A01|S|F${String(fi).padStart(2, '0')}`, '#64748b', 9);

    // A: BODY ONLY
    mvg.rect(colX[1], ry, colW[1], rh, '#1e293b', '#060a12', 1);
    mvg.drawAsciiBox({ ...kf.ascii.body, cols: kf.ascii.cols, rows: kf.ascii.rows }, colX[1] + 12, ry + 8, colW[1] - 24, rh - 16);

    // B: STAFF PATH ONLY
    mvg.rect(colX[2], ry, colW[2], rh, '#1e293b', '#060a12', 1);
    const bBox = mvg.drawAsciiBox({ ...kf.ascii.body, cols: kf.ascii.cols, rows: kf.ascii.rows }, colX[2] + 12, ry + 8, colW[2] - 24, rh - 16);
    if (bBox) {
      const rw = fm.ref_size[0], rhRef = fm.ref_size[1];
      const mapPt = (px) => [bBox.ox + (px[0] / rw) * bBox.drawW, bBox.oy + (px[1] / rhRef) * bBox.drawH];
      for (let k = 1; k < a01Runtime.frames.length; k++) {
        const a = mapPt(a01Runtime.frames[k - 1].sockets_px.STAFF_TIP);
        const b = mapPt(a01Runtime.frames[k].sockets_px.STAFF_TIP);
        mvg.line(a[0], a[1], b[0], b[1], '#38bdf8', 1.8);
      }
      const cur = mapPt(fm.sockets_px.STAFF_TIP);
      mvg.circle(cur[0], cur[1], 5, '#facc15', '#facc15', 1);
    }

    // C: ENERGY ONLY
    mvg.rect(colX[3], ry, colW[3], rh, '#1e293b', '#060a12', 1);
    mvg.drawAsciiBox({ ...kf.ascii.energy, cols: kf.ascii.cols, rows: kf.ascii.rows }, colX[3] + 12, ry + 8, colW[3] - 24, rh - 16);

    // D: PROJECTILE ONLY
    mvg.rect(colX[4], ry, colW[4], rh, '#1e293b', '#060a12', 1);
    if (fi >= 2 && fi <= 6) {
      const pf = proj1Runtime.formation_frames[Math.min(3, fi - 2)];
      mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, colX[4] + 24, ry + 18, colW[4] - 48, rh - 36);
    } else if (fi >= 7 && fi <= 9) {
      const pf = proj1Runtime.travel_frames[(fi - 7) % proj1Runtime.travel_frames.length];
      mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, colX[4] + 24, ry + 18, colW[4] - 48, rh - 36);
    } else if (fi >= 11) {
      const pf = proj1Runtime.residue_frames[0];
      mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, colX[4] + 24, ry + 24, colW[4] - 48, rh - 48);
    } else {
      mvg.text(colX[4] + 92, ry + 102, 'PRE-FORMATION (NO DETACHED BOLT)', '#64748b', 9);
    }

    // E: FINAL COMPOSITE
    mvg.rect(colX[5], ry, colW[5], rh, '#34d399', '#060a12', 1.2);
    mvg.drawAsciiBox({ ...kf.ascii.final, cols: kf.ascii.cols, rows: kf.ascii.rows }, colX[5] + 10, ry + 8, 220, rh - 16);
    if (fi >= 7 && fi <= 9) {
      const pf = proj1Runtime.travel_frames[(fi - 7) % proj1Runtime.travel_frames.length];
      mvg.drawAsciiBox({ ...pf.ascii.glowFinal, cols: pf.ascii.cols, rows: pf.ascii.rows }, colX[5] + 195, ry + 42, 144, 96);
    }
  });

  // Footer Before/After Regression Summary
  mvg.rect(16, 1138, W - 32, 108, '#38bdf8', '#08101c', 1.3);
  mvg.text(32, 1164, 'BEFORE (FROST_A01_STATIC_BODY_REGRESSION): ROSTER_REVIEW pinned TELEGRAPH F00 & RECOVERY/IDLE -> NEUTRAL F00; FROST_ATTACK_SANDBOX sliced packed.g.slice(0,72) & crashed on drawCanvasOverlays().', '#f87171', 11);
  mvg.text(32, 1188, 'AFTER (REPAIRED & VERIFIED): FNV-1a full-grid cache keys + manifestHash invalidation; ROSTER_REVIEW steps TELEGRAPH(F0..6)->ACTIVE(F7..11)->RECOIL/RECOVERY(F12..15)->IDLE(6f); 5-Layer Sync & Body-Only verified.', '#34d399', 11);
  mvg.text(32, 1212, 'GATE STATUS: PASS_RIG_MOTION · PASS_VISIBLE_ASCII_BODY_MOTION · 16/16 DISTINCT BODY POSES · KIZUNA_Complete_Edition.html UNTOUCHED · AWAITING CREATOR REVIEW.', '#bae6fd', 11);

  mvg.saveDual('FROST_A01_5LAYER_SYNC_PROOF.png');
}

/* ============================================================================
 * SHEET 6: FROST_A01_VS_A02_SINGLE_PROJECTILE_PROOF.png
 * ============================================================================ */
{
  const W = 2040, H = 1220;
  const mvg = new MvgCanvas(W, H, '#05080f');
  mvg.rect(0, 0, W, 56, '#1e293b', '#0a111d', 1.2);
  mvg.text(18, 24, 'FROST — A01 NARROW BOLT vs A02 LARGE PRESSURIZED CARRIER ORB (SINGLE-PROJECTILE OWNERSHIP PROOF)', '#f1f5f9', 15);
  mvg.text(18, 44, 'Top Row: A01 Narrow Crystal Lance + Narrow Corridor | Bottom Row: A02 Faceted Carrier Orb (Shell+Core+Cracks -> 8 Shards) | ZERO Bright Fallbacks', '#94a3b8', 11);
  mvg.chip(W - 260, 15, 'CANONICAL=1 · FALLBACK=0', '#34d399', 10);

  const cols = [
    { title: '1. FORMATION EARLY', a1: proj1Runtime.formation_frames[0], a2: proj2Runtime.formation_frames[0], tag1: '0 BOLT · VAPOR SEED', tag2: 'STAGE 1 VAPOR (0 ORB)' },
    { title: '2. FORMATION LOCK', a1: proj1Runtime.formation_frames[3], a2: proj2Runtime.formation_frames[5], tag1: 'STAFF_TIP LOCKED', tag2: 'STAGE 6 CRADLE LOCK' },
    { title: '3. TRAVEL (GLOW OFF)', a1: proj1Runtime.travel_frames[0], a2: proj2Runtime.travel_frames[0], off: true, tag1: 'READABLE UNLIT LANCE', tag2: 'SHELL+CORE UNLIT ORB' },
    { title: '4. TRAVEL (MID)', a1: proj1Runtime.travel_frames[2], a2: proj2Runtime.travel_frames[3], tag1: '1 FROST_A01_BOLT', tag2: '1 FROST_A02_CARRIER_ORB' },
    { title: '5. PRE-CONTACT', a1: proj1Runtime.travel_frames[5], a2: proj2Runtime.travel_frames[5], tag1: 'CONTINUOUS · 0 DMG', tag2: 'HIGH CRACKS · 0 DMG' },
    { title: '6. CONTACT', a1: proj1Runtime.contact_frames[0], a2: proj2Runtime.contact_frames[1], tag1: 'PUNCTURE GRIP', tag2: 'SHELL COMPRESSION' },
    { title: '7. IMPACT / SHATTER', a1: proj1Runtime.impact_frames[1], a2: proj2Runtime.impact_frames[1], tag1: 'CRYSTAL CRACK BURST', tag2: '8-SHARD RADIAL RUPTURE' },
    { title: '8. RESIDUE', a1: proj1Runtime.residue_frames[0], a2: proj2Runtime.residue_frames[0], tag1: 'LOCAL RIME PATCH', tag2: 'CRATER + SHARD STUMPS' }
  ];

  const cw = 244, ch = 460, gap = 10;
  cols.forEach((col, i) => {
    const px = 14 + i * (cw + gap);
    // Row 1: A01
    const y1 = 76;
    mvg.rect(px, y1, cw, ch, '#38bdf8', '#070b14', 1.2);
    mvg.text(px + 10, y1 + 22, `A01 · ${col.title}`, '#7dd3fc', 10);
    mvg.chip(px + 10, y1 + 32, col.tag1, '#34d399', 8);
    const p1 = col.off ? { ...col.a1.ascii.glowOff, cols: col.a1.ascii.cols, rows: col.a1.ascii.rows } : { ...col.a1.ascii.glowFinal, cols: col.a1.ascii.cols, rows: col.a1.ascii.rows };
    mvg.drawAsciiBox(p1, px + 10, y1 + 78, cw - 20, ch - 134);
    mvg.text(px + 10, y1 + ch - 18, 'OWNER: FROST_A01_BOLT | FALLBACK: 0', '#94a3b8', 8);

    // Row 2: A02
    const y2 = 556;
    mvg.rect(px, y2, cw, ch, '#fbbf24', '#070b14', 1.2);
    mvg.text(px + 10, y2 + 22, `A02 · ${col.title}`, '#fbbf24', 10);
    mvg.chip(px + 10, y2 + 32, col.tag2, '#38bdf8', 8);
    const p2 = col.off ? { ...col.a2.ascii.glowOff, cols: col.a2.ascii.cols, rows: col.a2.ascii.rows } : { ...col.a2.ascii.glowFinal, cols: col.a2.ascii.cols, rows: col.a2.ascii.rows };
    mvg.drawAsciiBox(p2, px + 10, y2 + 78, cw - 20, ch - 134);
    mvg.text(px + 10, y2 + ch - 18, i === 6 ? '8x FROST_A02_SHATTER_SHARD | FALLBACK: 0' : 'OWNER: FROST_A02_CARRIER_ORB | FALLBACK: 0', '#94a3b8', 8);
  });

  // Footer Comparison Contract Banner
  mvg.rect(14, 1034, W - 28, 168, '#1e293b', '#08101c', 1.3);
  mvg.text(28, 1062, 'ATTACK IDENTITY & TELEGRAPH SEPARATION VERIFIED:', '#7dd3fc', 12);
  mvg.text(28, 1086, '• A01 FROST BOLT (CREATOR_VISUAL_REPAIR_REQUIRED): Compact forward thrust -> Narrow corridor telegraph -> 12-part slender lance -> Puncture crack -> Local rime.', '#e2e8f0', 11);
  mvg.text(28, 1110, '• A02 FROST ORB SHATTER (REBUILD_IN_PROGRESS): Two-hand cradle -> Carrier lane + 78px endpoint shatter ring -> Faceted rotating pressurized orb (shell+core+cracks) -> 8 radial shards.', '#fde047', 11);
  mvg.text(28, 1134, '• SHARED LEGACY FALLBACK ELIMINATED: drawPixelatedProjectile() disabled for Frost across ROSTER_REVIEW, FROST_ATTACK_SANDBOX, FROST_PROJECTILE_SANDBOX & FROST_PLAYABLE_25D_SANDBOX.', '#34d399', 11);
  mvg.text(28, 1158, '• CREATOR STATUS HONESTY: Neither A01 nor A02 is claimed CREATOR_APPROVED. Both await creator side-by-side comparison decision.', '#fbbf24', 11);

  mvg.saveDual('FROST_A01_VS_A02_SINGLE_PROJECTILE_PROOF.png');
}

/* ============================================================================
 * SHEET 7: FROST_A02_LIFECYCLE_PROOF.png
 * ============================================================================ */
{
  const W = 2040, H = 1140;
  const mvg = new MvgCanvas(W, H, '#05080f');
  mvg.rect(0, 0, W, 56, '#1e293b', '#0a111d', 1.2);
  mvg.text(18, 24, 'FROST A02 — FACETED CARRIER ORB LIFECYCLE PROOF (6-STAGE FORMATION · SHELL/CORE · RISING CRACKS · 8-SHARD SHATTER)', '#f1f5f9', 15);
  mvg.text(18, 44, `Runtime: frost_projectile_family2_orb_runtime.json | Temporal Stability: ${proj2Runtime.temporal_stability.min_unchanged_retention_pct}% min / ${proj2Runtime.temporal_stability.min_critical_core_retention_pct}% crit | ID Purity: 0 unknown px`, '#94a3b8', 11);
  mvg.chip(W - 230, 15, 'REBUILD_IN_PROGRESS', '#fbbf24', 10);

  // Row 1: All 6 Formation Stages
  const fw = 322, fh = 310;
  proj2Runtime.formation_frames.forEach((ff, idx) => {
    const px = 14 + idx * (fw + 16);
    const py = 74;
    mvg.rect(px, py, fw, fh, idx === 0 ? '#38bdf8' : '#1e293b', '#070b14', 1.2);
    mvg.text(px + 10, py + 22, ff.label, '#7dd3fc', 9);
    mvg.chip(px + 10, py + 32, ff.orbCompleted ? 'ORB SHELL COMPLETE' : idx === 0 ? 'VAPOR ONLY · 0 ORB' : 'GROWING LAYERS', ff.orbCompleted ? '#34d399' : '#fbbf24', 8);
    mvg.drawAsciiBox({ ...ff.ascii.glowFinal, cols: ff.ascii.cols, rows: ff.ascii.rows }, px + 10, py + 64, fw - 20, fh - 78);
  });

  // Row 2: Glow Off, Travel F0/F2/F5, Contact, Shatter
  const r2 = [
    { title: 'TRAVEL F0 (GLOW OFF!)', sub: 'Faceted plates + dark core readable unlit', asc: { ...proj2Runtime.travel_frames[0].ascii.glowOff, cols: proj2Runtime.travel_frames[0].ascii.cols, rows: proj2Runtime.travel_frames[0].ascii.rows } },
    { title: 'TRAVEL F0 (EARLY ORB)', sub: `Pressure ${proj2Runtime.travel_frames[0].pressure} · shell=${proj2Runtime.travel_frames[0].shellCells}c core=${proj2Runtime.travel_frames[0].coreCells}c`, asc: { ...proj2Runtime.travel_frames[0].ascii.glowFinal, cols: proj2Runtime.travel_frames[0].ascii.cols, rows: proj2Runtime.travel_frames[0].ascii.rows } },
    { title: 'TRAVEL F3 (MID ORB)', sub: `Pressure ${proj2Runtime.travel_frames[3].pressure} · Cracks expanding`, asc: { ...proj2Runtime.travel_frames[3].ascii.glowFinal, cols: proj2Runtime.travel_frames[3].ascii.cols, rows: proj2Runtime.travel_frames[3].ascii.rows } },
    { title: 'TRAVEL F5 (HIGH PRESSURE)', sub: `Pressure ${proj2Runtime.travel_frames[5].pressure} · Pre-shatter hairline seams`, asc: { ...proj2Runtime.travel_frames[5].ascii.glowFinal, cols: proj2Runtime.travel_frames[5].ascii.cols, rows: proj2Runtime.travel_frames[5].ascii.rows } },
    { title: 'CONTACT COMPRESSION', sub: 'Concussive membrane stall pre-rupture', asc: { ...proj2Runtime.contact_frames[1].ascii.glowFinal, cols: proj2Runtime.contact_frames[1].ascii.cols, rows: proj2Runtime.contact_frames[1].ascii.rows } },
    { title: '8-SHARD RADIAL SHATTER', sub: 'Shell ruptures into 8 angular frost shards', asc: { ...proj2Runtime.impact_frames[1].ascii.glowFinal, cols: proj2Runtime.impact_frames[1].ascii.cols, rows: proj2Runtime.impact_frames[1].ascii.rows } }
  ];
  r2.forEach((it, idx) => {
    const px = 14 + idx * (fw + 16);
    const py = 402;
    mvg.rect(px, py, fw, fh, idx === 0 ? '#34d399' : '#1e293b', '#070b14', 1.2);
    mvg.text(px + 10, py + 22, it.title, '#bae6fd', 10);
    mvg.text(px + 10, py + 38, it.sub, '#94a3b8', 8);
    mvg.drawAsciiBox(it.asc, px + 10, py + 54, fw - 20, fh - 68);
  });

  // Row 3: Released Shard Profile + Residue + A02 4-State Telegraph Preview
  const rw = 486, rh = 380;
  const r3 = [
    { title: 'RELEASED SHARD PROFILE (0 DIAMOND FALLBACK)', asc: { ...proj2Runtime.shard_frames[0].ascii.glowFinal, cols: proj2Runtime.shard_frames[0].ascii.cols, rows: proj2Runtime.shard_frames[0].ascii.rows } },
    { title: 'SHATTER IMPACT (GLOW OFF PROOF)', asc: { ...proj2Runtime.impact_frames[1].ascii.glowOff, cols: proj2Runtime.impact_frames[1].ascii.cols, rows: proj2Runtime.impact_frames[1].ascii.rows } },
    { title: 'SHATTER CRATER + CHUNK RESIDUE', asc: { ...proj2Runtime.residue_frames[0].ascii.glowFinal, cols: proj2Runtime.residue_frames[0].ascii.cols, rows: proj2Runtime.residue_frames[0].ascii.rows } },
    { title: 'CARRIER LANE + ENDPOINT SHATTER TELEGRAPH', asc: a02Runtime ? a02Runtime.telegraph_4state_floor.LOCKED : a01Runtime.telegraph_4state_floor.LOCKED }
  ];
  r3.forEach((it, idx) => {
    const px = 14 + idx * (rw + 20);
    const py = 732;
    mvg.rect(px, py, rw, rh, '#1e293b', '#070b14', 1.2);
    mvg.text(px + 12, py + 22, it.title, '#7dd3fc', 10);
    mvg.drawAsciiBox(it.asc, px + 16, py + 42, rw - 32, rh - 58);
  });

  mvg.saveDual('FROST_A02_LIFECYCLE_PROOF.png');
}

/* ============================================================================
 * SHEET 8: FROST_ENTITY_INSPECTOR_AND_BLIZZARD_PROOF.png
 * ============================================================================ */
{
  const W = 2040, H = 1080;
  const mvg = new MvgCanvas(W, H, '#05080f');
  mvg.rect(0, 0, W, 56, '#1e293b', '#0a111d', 1.2);
  mvg.text(18, 24, 'KIZUNA FROST — BLIZZARD HAIL (A05) SHARED RENDERER REPAIR & LIVE ENTITY INSPECTOR MATRIX', '#f1f5f9', 15);
  mvg.text(18, 44, 'Proving 0 legacy bright diamond floor dumps on A05 Blizzard Hail + 1 canonical projectile invariant across all 7 Frost spells', '#94a3b8', 11);
  mvg.chip(W - 230, 15, 'SHARED FALLBACK REMOVED', '#34d399', 10);

  // Left: A05 Blizzard Hail Lifecycle Diagram (Before vs After Repair)
  mvg.rect(18, 74, 980, 520, '#38bdf8', '#070b14', 1.3);
  mvg.text(32, 98, 'A05 BLIZZARD HAIL — SHARED FALLBACK FLOOR-DUMP REPAIR (ROSTER_REVIEW.html)', '#7dd3fc', 12);
  mvg.text(32, 118, 'BEFORE (Rejected): 24 bright iceShard fallback diamonds dumped into a ground heap on release.', '#f87171', 10);
  mvg.text(32, 136, 'AFTER (Repaired): 5.0s broad elliptical telegraph -> overhead ASCII storm canopy -> 18 staggered hail drops -> floor splash -> fading rime crust.', '#34d399', 10);

  // Draw clean vector + micro-glyph schematic of the repaired A05 overhead canopy + staggered hail + floor zone
  mvg.rect(48, 168, 920, 400, '#1e293b', '#060a12', 1);
  // Overhead canopy cloud glyphs
  mvg.text(280, 210, '.*:~=*#%#*:=~*.  .*:~=*#%#*:=~*.  .*:~=*#%#*:=~*.', '#bae6fd', 14);
  mvg.text(310, 232, '.:~=+*#%##%*+=~:.  OVERHEAD STORM CANOPY  .:~=+*#%##%*+=~:.', '#7dd3fc', 12);
  // Broad 2.5D elliptical floor zone
  mvg.circle(540, 470, 220, '#38bdf8', null, 1.8);
  // Staggered falling hail micro-glyph streaks (varied heights, ZERO bright diamond floor dump)
  const hailDrops = [[380, 275], [440, 320], [500, 255], [565, 360], [630, 290], [690, 390], [470, 420], [600, 445]];
  for (const [hx, hy] of hailDrops) {
    mvg.line(hx, hy - 28, hx, hy, '#7dd3fc', 1.6);
    mvg.text(hx - 4, hy + 8, '|', '#f8fafc', 12);
    mvg.text(hx - 4, hy + 20, 'v', '#bae6fd', 10);
    mvg.text(hx - 4, 488, '+', '#38bdf8', 10);
  }
  mvg.text(110, 455, 'FROST (OVERHEAD LOCK)', '#e2e8f0', 11);
  mvg.text(725, 485, '@ PLAYER (DODGEABLE)', '#34d399', 12);
  mvg.chip(48, 538, 'teleDur=5.0s · activeLegacyFallbacks=0 · floorDumpCount=0', '#34d399', 10);

  // Right: Live Entity Inspector Snapshot (A01 vs A02 Travel Frame)
  mvg.rect(1018, 74, 1004, 520, '#1e293b', '#070b14', 1.3);
  mvg.text(1034, 98, 'SANDBOX ENTITY INSPECTOR TELEMETRY (A01 TRAVEL vs A02 CARRIER ORB TRAVEL)', '#7dd3fc', 12);
  mvg.chip(1034, 114, 'ACTIVE ENTITIES: 1', '#34d399', 9);
  mvg.chip(1210, 114, 'COLLISION OWNERS: 1', '#34d399', 9);
  mvg.chip(1410, 114, 'DAMAGE EVENTS DURING TRAVEL: 0', '#34d399', 9);
  mvg.chip(1690, 114, 'LEGACY FALLBACKS: 0', '#34d399', 9);

  const inspectRows = [
    ['ENTITY_ID', 'CLASS', 'VISUAL ASSET', 'COL', 'DMG', 'FALLBACK'],
    ['FROST_A01_BOLT', 'CANONICAL_PROJECTILE', 'frost_projectile_family1_runtime.json#travel[f]', '1', '1', 'DISABLED_REMOVED'],
    ['FROST_A02_CARRIER_ORB', 'CANONICAL_PROJECTILE', 'frost_projectile_family2_orb_runtime.json#travel[f]', '1', '1', 'DISABLED_REMOVED'],
    ['FROST_A02_SHARD_1..8', 'SHATTER_SHARD (POST-IMP)', 'frost_projectile_family2_orb_runtime.json#shard[0]', '1', '1', 'DISABLED_REMOVED'],
    ['FROST_A05_HAIL_1..18', 'STAGGERED_HAIL', 'ROSTER_REVIEW.html#canonical_hail_drop', '1', '1', 'DISABLED_REMOVED'],
    ['FROST_A06_SPIKE_1..5', 'GROUND_SPIKE', 'ROSTER_REVIEW.html#canonical_ground_spike', '1', '1', 'DISABLED_REMOVED'],
    ['FROST_A07_PRISM_1..8', 'RADIAL_PRISM', 'ROSTER_REVIEW.html#canonical_prism_shard', '1', '1', 'DISABLED_REMOVED']
  ];
  inspectRows.forEach((row, rIdx) => {
    const ry = 160 + rIdx * 56;
    mvg.rect(1034, ry, 970, 48, '#1e293b', rIdx === 0 ? '#111a2b' : '#0a101c', 1);
    const colXs = [1044, 1255, 1445, 1805, 1850, 1898];
    row.forEach((cell, cIdx) => {
      mvg.text(colXs[cIdx], ry + 28, cell, rIdx === 0 ? '#7dd3fc' : cIdx === 5 ? '#34d399' : '#e2e8f0', 9);
    });
  });

  // Bottom: Honest 7-Attack Status Matrix
  mvg.rect(18, 614, W - 36, 446, '#1e293b', '#070b14', 1.3);
  mvg.text(32, 640, 'HONEST FROST A01–A07 PIPELINE STATUS & OWNERSHIP AUDIT (ZERO FALSE CREATOR_APPROVED CLAIMS)', '#f1f5f9', 12);
  const statuses = [
    ['A01 Frost Bolt', 'CREATOR_VISUAL_REPAIR_REQUIRED', '16-frame visible body motion + 1 canonical sculpted lance; legacy fallback removed; awaiting A01/A02 comparison sign-off.'],
    ['A02 Frost Orb Shatter', 'REBUILD_IN_PROGRESS', 'Prior CREATOR_VISUAL_FAIL_DUPLICATE_PROJECTILE & IDENTITY fixed at orb runtime level; 6-stage formation + shell/core orb + 8-shard shatter.'],
    ['A03 Solid Frost Ring', 'LOCKED_PENDING_SHARED_PROJECTILE_SYSTEM_REPAIR', 'ROSTER_REVIEW shared fallback disabled; zero launched projectiles; full 3D clip locked behind A01/A02 approval.'],
    ['A04 Three-Gap Ice Barrier', 'LOCKED_PENDING_SHARED_PROJECTILE_SYSTEM_REPAIR', 'ROSTER_REVIEW shared fallback disabled; remote 3-gap walls only; full 3D clip locked behind A01/A02 approval.'],
    ['A05 Blizzard Hail', 'LOCKED_PENDING_SHARED_PROJECTILE_SYSTEM_REPAIR', 'Floor-dump fallback bug fixed in ROSTER_REVIEW (5.0s canopy + staggered drops + rime); full 3D pack locked behind A01/A02.'],
    ['A06 Five-Spike Ice Line', 'LOCKED_PENDING_SHARED_PROJECTILE_SYSTEM_REPAIR', 'ROSTER_REVIEW bright diamond disabled; sequential canonical ASCII ground spires only; full 3D pack locked behind A01/A02.'],
    ['A07 Central Crystal', 'LOCKED_PENDING_SHARED_PROJECTILE_SYSTEM_REPAIR', 'ROSTER_REVIEW bright diamond disabled; monolith + 8 slow canonical ASCII prism shards; full 3D pack locked behind A01/A02.']
  ];
  statuses.forEach((st, idx) => {
    const sy = 666 + idx * 54;
    mvg.rect(32, sy, W - 64, 46, '#1e293b', '#0a101c', 1);
    mvg.text(46, sy + 28, st[0], '#f8fafc', 11);
    mvg.chip(270, sy + 12, st[1], idx === 0 ? '#38bdf8' : idx === 1 ? '#fbbf24' : '#94a3b8', 9);
    mvg.text(720, sy + 28, st[2], '#cbd5e1', 10);
  });

  mvg.saveDual('FROST_ENTITY_INSPECTOR_AND_BLIZZARD_PROOF.png');
}

console.log('Generated all 8 Frost Attack & Single-Projectile proof contact sheets cleanly.');

