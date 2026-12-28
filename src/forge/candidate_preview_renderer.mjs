/**
 * Reusable 2.5D ASCII Engine — Material-Specific Before / Candidate / Split Preview Renderer
 *
 * Draws real animated Canvas2D comparisons for every registered evolution candidate:
 *  - Fireball & Pyro Plume (incandescent core + turbulent tongues + embers + scorch)
 *  - Meteor & Meteor Storm (diagonal falling boulders + converging ground shadow ellipses + craters)
 *  - Blizzard Storm Canopy (overhead cloud deck + individual shards + micro-impacts)
 *  - Frost Ice Cage (Bone Prison physical icicle pillars with crisp escape gaps)
 *  - Isoka Bungee Gum (twin harmonic elastic pink strands + 5-leg 90-degree card path + card pins)
 *  - Ronin Iaijutsu Sword Trail (weighted steel glint arc + swept capsule + impact sparks)
 *  - Brinebeard Chained Anchor Hook (articulated iron chain-link tether + anchor head)
 *  - Happi 3D-to-ASCII Armor Rig (48x66 vs 60x82 glyph density armor comparison)
 *  - Item Forge Metallurgy & Gem Preview (authentic metallurgy ramps + gemstone refraction)
 *  - Dungeon Terrain & Pillars (flat markers vs 2.5D extruded stone pillars with directional depth)
 *
 * Strictly zero GPU blur or filter calls — 100% crisp Canvas2D strokes, fills, and ASCII glyphs.
 */

import {
  drawAsciiVolumetricFireball,
  drawAsciiMeteorDescentAndImpact,
  drawAsciiBlizzardStorm,
  drawAsciiIceCage,
  drawAsciiBungeeGumTether,
  drawAsciiRoninIaijutsuSlash,
  drawAsciiBrinebeardHookChain,
} from '../shared/ascii_vfx_renderer.mjs';

function drawBeforeLabel(ctx, x, y, text) {
  ctx.save();
  ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawGridFloor(ctx, w, h) {
  ctx.fillStyle = '#07090f';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = 0; gx < w; gx += 36) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
  }
  for (let gy = 0; gy < h; gy += 36) {
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
  }
  ctx.stroke();
}

function renderFireball(ctx, w, h, t, isCandidate) {
  const cy = h * 0.52;
  const cx = w * (0.24 + ((t * 0.42) % 0.58));
  if (!isCandidate) {
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('===*===', cx, cy);
    return;
  }
  // 100% pure luminous painterly ASCII combustion fireball (Lina 90% ASCII density standard)
  drawAsciiVolumetricFireball(ctx, cx, cy, 0, 22, t * 60, {
    element: 'fire',
    tailMult: 4.6,
    groundOffsetY: 34,
  });
}

function renderMeteorStorm(ctx, w, h, t, isCandidate) {
  const targets = [
    { x: w * 0.28, y: h * 0.70, phase: 0.0 },
    { x: w * 0.56, y: h * 0.75, phase: 0.34 },
    { x: w * 0.76, y: h * 0.64, phase: 0.67 },
  ];
  if (!isCandidate) {
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    for (const tg of targets) {
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  const tick = t * 60;
  for (const tg of targets) {
    const p = (t * 0.52 + tg.phase) % 1;
    const isImpact = p > 0.68;
    const prog = isImpact ? 1 : (p / 0.68);
    const postT = isImpact ? (p - 0.68) / 0.32 : 0;
    drawAsciiMeteorDescentAndImpact(ctx, tg.x, tg.y, 52, prog, isImpact, postT, tick, {
      element: 'fire',
      floorSquash: 0.48,
      startWz: 215,
      driftX: -95,
    });
  }
}

function renderBlizzard(ctx, w, h, t, isCandidate) {
  const cx = w * 0.5;
  const gy = h * 0.74;
  if (!isCandidate) {
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, gy, 115, 42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + t * 2;
      ctx.fillText('*', cx + Math.cos(a) * 78, gy + Math.sin(a) * 26);
    }
    return;
  }
  drawAsciiBlizzardStorm(ctx, cx, gy, 112, t * 60, {
    floorSquash: 0.38,
    cloudHeight: Math.max(96, h * 0.48),
  });
}

function renderIceCage(ctx, w, h, t, isCandidate) {
  const cx = w * 0.5;
  const cy = h * 0.58;
  const rx = 86;
  const ry = 46;
  if (!isCandidate) {
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, (Math.PI * 2 * g) / 3 + 0.35, (Math.PI * 2 * (g + 1)) / 3 - 0.35);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    return;
  }
  const rise = Math.min(1, 0.35 + ((t * 0.9) % 1) * 1.4);
  drawAsciiIceCage(ctx, cx, cy, rx, ry, rise, t * 60);
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ESCAPE GAP', cx, cy + ry + 18);
}

function renderBungeeGum(ctx, w, h, t, isCandidate) {
  const p1 = { x: w * 0.18, y: h * 0.62 };
  const p2 = { x: w * 0.45, y: h * 0.34 };
  const p3 = { x: w * 0.78, y: h * 0.56 };
  const card = { x: w * 0.25 + ((t * 0.6) % 0.55) * w, y: h * 0.74 - Math.floor(((t * 0.6) % 0.55) * 4) * 18 };
  if (!isCandidate) {
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.stroke();
    ctx.fillStyle = '#fdf2f8';
    ctx.fillRect(p1.x - 5, p1.y - 7, 10, 14);
    ctx.fillRect(p3.x - 5, p3.y - 7, 10, 14);
    return;
  }
  const drawWall = (a, b) => {
    drawAsciiBungeeGumTether(ctx, a.x, a.y, b.x, b.y, t * 60, { amp: 6.5 });
  };
  drawWall(p1, p2);
  drawWall(p2, p3);
  for (const pt of [p1, p2, p3, card]) {
    ctx.fillStyle = '#fdf2f8';
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 1.5;
    ctx.fillRect(pt.x - 8, pt.y - 11, 16, 22);
    ctx.strokeRect(pt.x - 8, pt.y - 11, 16, 22);
    ctx.fillStyle = '#be185d';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A', pt.x, pt.y);
  }
}

function renderRoninSword(ctx, w, h, t, isCandidate) {
  const cx = w * 0.48;
  const cy = h * 0.56;
  const sweep = -1.2 + ((t * 1.1) % 1) * 2.4;
  if (!isCandidate) {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 68, sweep - 0.5, sweep);
    ctx.stroke();
    return;
  }
  drawAsciiRoninIaijutsuSlash(ctx, cx, cy, sweep, 70, 1.35, t * 60);
  // Swept 2.5D hitbox line
  const tx = cx + Math.cos(sweep) * 70;
  const ty = cy + Math.sin(sweep) * 70;
  ctx.strokeStyle = 'rgba(216, 180, 92, 0.48)';
  ctx.lineWidth = 1.25;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
}

function renderBrinebeardHook(ctx, w, h, t, isCandidate) {
  const x0 = w * 0.16;
  const y0 = h * 0.54;
  const ext = 0.2 + 0.65 * Math.abs(Math.sin(t * 2.1));
  const x1 = x0 + ext * w * 0.68;
  const y1 = y0 - 8;
  if (!isCandidate) {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('J', x1, y1 + 6);
    return;
  }
  drawAsciiBrinebeardHookChain(ctx, x0, y0, x1, y1, t * 60, { drawHead: true });
}

function renderHappiRig(ctx, w, h, _t, isCandidate) {
  const cx = w * 0.5;
  const cy = h * 0.52;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rows = isCandidate
    ? [
        '   ..++@@++..   ',
        '  /==O====O==\\  ',
        ' [##========##] ',
        ' |/|==####==|\\| ',
        '  ||  ####  ||  ',
        '  [|  ====  |]  ',
        '  /|  /  \\  |\\  ',
        '  ==  ==  ==    ',
      ]
    : [
        '   ..@@..   ',
        '  [======]  ',
        '  |  ##  |  ',
        '  |  ==  |  ',
        '   /    \\   ',
      ];
  ctx.font = isCandidate ? '700 12px "JetBrains Mono", monospace' : '12px "JetBrains Mono", monospace';
  rows.forEach((r, idx) => {
    ctx.fillStyle = isCandidate ? (idx < 3 ? '#f3e5b5' : idx < 5 ? '#94a3b8' : '#cbd5e1') : '#94a3b8';
    ctx.fillText(r, cx, cy + (idx - rows.length * 0.5) * (isCandidate ? 14 : 18));
  });
  ctx.fillStyle = '#d4a938';
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.fillText(isCandidate ? '60x82 DENSITY (+56%)' : '48x66 BASELINE', cx, h * 0.86);
}

function renderItemMetallurgy(ctx, w, h, t, isCandidate) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  if (!isCandidate) {
    ctx.strokeStyle = '#64748b';
    ctx.strokeRect(cx - 28, cy - 28, 56, 56);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ITEM', cx, cy + 4);
    return;
  }
  const glint = Math.sin(t * 4) * 0.5 + 0.5;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(cx - 38, cy - 38, 76, 76);
  ctx.strokeStyle = '#d4a938';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 38, cy - 38, 76, 76);
  // Metallurgy blade + gemstone socket
  ctx.strokeStyle = glint > 0.5 ? '#f8fafc' : '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy + 20);
  ctx.lineTo(cx + 18, cy - 18);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy + 12);
  ctx.lineTo(cx - 2, cy + 4);
  ctx.lineTo(cx - 10, cy - 4);
  ctx.lineTo(cx - 18, cy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('METALLURGY + GEM', cx, h * 0.84);
}

function renderTerrainPillars(ctx, w, h, _t, isCandidate) {
  const pillars = [{ x: w * 0.34, y: h * 0.6 }, { x: w * 0.66, y: h * 0.58 }];
  for (const p of pillars) {
    if (!isCandidate) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x + 8, p.y + 8, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(p.x - 20, p.y - 46, 40, 50);
    ctx.fillStyle = '#475569';
    ctx.fillRect(p.x - 22, p.y - 52, 44, 10);
    ctx.strokeStyle = '#d4a938';
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x - 20, p.y - 46, 40, 50);
  }
}

function dispatchCandidateScene(ctx, w, h, candidateId, t, isCandidate) {
  switch (candidateId) {
    case 'vfx_fireball': return renderFireball(ctx, w, h, t, isCandidate);
    case 'vfx_meteor_storm': return renderMeteorStorm(ctx, w, h, t, isCandidate);
    case 'vfx_blizzard': return renderBlizzard(ctx, w, h, t, isCandidate);
    case 'vfx_ice_cage': return renderIceCage(ctx, w, h, t, isCandidate);
    case 'vfx_isoka_bungee_gum': return renderBungeeGum(ctx, w, h, t, isCandidate);
    case 'vfx_ronin_sword': return renderRoninSword(ctx, w, h, t, isCandidate);
    case 'vfx_brinebeard_hook': return renderBrinebeardHook(ctx, w, h, t, isCandidate);
    case 'rig_happi_ascii': return renderHappiRig(ctx, w, h, t, isCandidate);
    case 'forge_item_metallurgy': return renderItemMetallurgy(ctx, w, h, t, isCandidate);
    case 'terrain_dungeon_pillars': return renderTerrainPillars(ctx, w, h, t, isCandidate);
    default: return renderFireball(ctx, w, h, t, isCandidate);
  }
}

/**
 * Renders BEFORE, CANDIDATE, or SPLIT side-by-side comparison onto any Canvas2D context.
 */
export function renderCandidatePreview(ctx, w, h, candidateId, mode = 'CANDIDATE', timeSec = 0, splitRatio = 0.5) {
  ctx.save();
  drawGridFloor(ctx, w, h);

  if (mode === 'BEFORE') {
    dispatchCandidateScene(ctx, w, h, candidateId, timeSec, false);
    drawBeforeLabel(ctx, 10, 10, 'BEFORE (ORIGINAL ARCHIVE)');
  } else if (mode === 'SPLIT') {
    const splitX = Math.max(24, Math.min(w - 24, Math.round(w * splitRatio)));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, splitX, h);
    ctx.clip();
    dispatchCandidateScene(ctx, w, h, candidateId, timeSec, false);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(splitX, 0, w - splitX, h);
    ctx.clip();
    dispatchCandidateScene(ctx, w, h, candidateId, timeSec, true);
    ctx.restore();

    ctx.strokeStyle = '#d4a938';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(splitX, 0);
    ctx.lineTo(splitX, h);
    ctx.stroke();

    drawBeforeLabel(ctx, 10, 10, 'BEFORE');
    drawBeforeLabel(ctx, splitX + 10, 10, 'CANDIDATE');
  } else {
    dispatchCandidateScene(ctx, w, h, candidateId, timeSec, true);
    drawBeforeLabel(ctx, 10, 10, 'CANDIDATE (UPGRADED)');
  }
  ctx.restore();
}
