/**
 * KIZUNA — Prebaked Painterly ASCII Citadel & 4-Beat Opening Scene Renderer
 *
 * Canonical Aesthetic Pillar:
 *   DARK MEDIEVAL FANTASY + MYSTICAL SCIENCE FICTION
 *   + ANCIENT SUPERNATURAL POWER + DENSE PAINTERLY ASCII CRAFTSMANSHIP
 *
 * Strict Weak-iGPU Performance Rules:
 *   - Prebakes full static layered ASCII scene per (variant, width, height) into an offscreen canvas cache.
 *   - Per-frame render uses ONE cached drawImage + minimal deterministic ember/star sparkle points.
 *   - ZERO ctx.filter, ZERO ctx.shadowBlur, ZERO per-frame radial/linear gradient allocations.
 *   - Obeys reducedMotion cleanly.
 */

const _SCENE_CACHE = new Map();
const MAX_SCENE_CACHE = 8;

const FIVE_SIGNS = ['ECHO', 'GATE', 'PETAL', 'QUILL', 'RIBBON'];

function createSceneRng(seed = 20260401) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cacheGet(key) {
  if (!_SCENE_CACHE.has(key)) return null;
  const v = _SCENE_CACHE.get(key);
  _SCENE_CACHE.delete(key);
  _SCENE_CACHE.set(key, v);
  return v;
}

function cacheSet(key, val) {
  if (_SCENE_CACHE.has(key)) _SCENE_CACHE.delete(key);
  while (_SCENE_CACHE.size >= MAX_SCENE_CACHE) {
    const oldest = _SCENE_CACHE.keys().next().value;
    _SCENE_CACHE.delete(oldest);
  }
  _SCENE_CACHE.set(key, val);
}

function makeOffscreenCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function drawAsciiBand(bctx, rows, x, y, stepY, color, font, align = 'center') {
  bctx.save();
  bctx.font = font;
  bctx.fillStyle = color;
  bctx.textAlign = align;
  bctx.textBaseline = 'middle';
  for (let i = 0; i < rows.length; i++) {
    bctx.fillText(rows[i], x, y + i * stepY);
  }
  bctx.restore();
}

function drawAstrolabeArcs(bctx, cx, cy, baseR, s) {
  bctx.save();
  bctx.translate(cx, cy);
  const rings = [
    { r: baseR * 0.48, col: 'rgba(138, 103, 48, 0.24)', dash: [6, 8], lw: 1 },
    { r: baseR * 0.72, col: 'rgba(212, 169, 56, 0.24)', dash: [], lw: 1.2 },
    { r: baseR * 0.96, col: 'rgba(56, 189, 248, 0.16)', dash: [3, 8], lw: 1 },
    { r: baseR * 1.18, col: 'rgba(138, 103, 48, 0.16)', dash: [14, 10], lw: 1 },
  ];
  for (const ring of rings) {
    bctx.beginPath();
    bctx.setLineDash(ring.dash);
    bctx.strokeStyle = ring.col;
    bctx.lineWidth = ring.lw;
    bctx.arc(0, 0, ring.r, 0, Math.PI * 2);
    bctx.stroke();
  }
  bctx.setLineDash([]);
  const tickR1 = baseR * 0.68;
  const tickR2 = baseR * 0.76;
  bctx.strokeStyle = 'rgba(212, 169, 56, 0.34)';
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const major = deg % 45 === 0;
    const rA = major ? tickR1 - 6 * s : tickR1;
    const rB = major ? tickR2 + 6 * s : tickR2;
    bctx.lineWidth = major ? 1.5 : 0.9;
    bctx.beginPath();
    bctx.moveTo(Math.cos(rad) * rA, Math.sin(rad) * rA);
    bctx.lineTo(Math.cos(rad) * rB, Math.sin(rad) * rB);
    bctx.stroke();
  }

  // Haloed 5 Sign Seal Medallions cleanly framing the upper crown arch
  bctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "JetBrains Mono", ui-monospace, monospace`;
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  for (let i = 0; i < 5; i++) {
    const angle = -Math.PI * 0.70 + (i / 4) * Math.PI * 0.40;
    const nx = Math.cos(angle) * baseR * 0.96;
    const ny = Math.sin(angle) * baseR * 0.96;
    bctx.fillStyle = '#070910';
    bctx.beginPath();
    bctx.arc(nx, ny, 11.5 * s, 0, Math.PI * 2);
    bctx.fill();
    bctx.strokeStyle = i === 1 || i === 4 ? '#38bdf8' : '#d4a938';
    bctx.lineWidth = 1.4;
    bctx.stroke();
    bctx.fillStyle = i === 1 || i === 4 ? '#bae6fd' : '#f6e08e';
    bctx.fillText(FIVE_SIGNS[i][0], nx, ny + 0.5);
  }
  bctx.restore();
}

function drawHappiFigure(bctx, x, y, s, opts = {}) {
  const pose = opts.pose || 'stand';
  const cloakHex = opts.cloakHex || '#1e2433';
  const trimHex = opts.trimHex || '#d4a938';
  const steelHex = '#e2e8f0';
  bctx.save();
  bctx.translate(x, y);

  if (pose !== 'fall') {
    bctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    bctx.beginPath();
    bctx.ellipse(0, 2 * s, 18 * s, 5 * s, 0, 0, Math.PI * 2);
    bctx.fill();
  }

  if (pose === 'fall') {
    bctx.rotate(-0.38);
    // Flowing billowing cloak
    bctx.fillStyle = '#111622';
    bctx.beginPath();
    bctx.moveTo(-12 * s, -24 * s);
    bctx.lineTo(15 * s, -30 * s);
    bctx.lineTo(20 * s, 4 * s);
    bctx.lineTo(-4 * s, 12 * s);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = trimHex;
    bctx.lineWidth = Math.max(1.2, 1.4 * s);
    bctx.stroke();

    // Boots & legs trailing upward
    bctx.strokeStyle = '#64748b';
    bctx.lineWidth = Math.max(2, 3 * s);
    bctx.beginPath();
    bctx.moveTo(-3 * s, -20 * s);
    bctx.lineTo(-7 * s, -36 * s);
    bctx.moveTo(5 * s, -22 * s);
    bctx.lineTo(9 * s, -38 * s);
    bctx.stroke();

    // Head & Vanguard crest
    bctx.fillStyle = '#0c0f18';
    bctx.beginPath();
    bctx.arc(0, 12 * s, 6.2 * s, 0, Math.PI * 2);
    bctx.fill();
    bctx.strokeStyle = trimHex;
    bctx.lineWidth = Math.max(1.1, 1.3 * s);
    bctx.stroke();

    // Trailing Crimson Ribbon remnant caught on wrist
    bctx.strokeStyle = '#ef4444';
    bctx.lineWidth = Math.max(1.6, 2.2 * s);
    bctx.beginPath();
    bctx.moveTo(6 * s, 4 * s);
    bctx.lineTo(18 * s, -18 * s);
    bctx.lineTo(13 * s, -36 * s);
    bctx.stroke();
    bctx.restore();
    return;
  }

  const lean = pose === 'search' ? 4.5 * s : 0;
  // Wind-whipped asymmetric cloak silhouette
  bctx.fillStyle = cloakHex;
  bctx.beginPath();
  bctx.moveTo(-15 * s, 0);
  bctx.lineTo(-10 * s, -34 * s);
  bctx.lineTo(9 * s + lean, -34 * s);
  bctx.lineTo(15 * s, -1 * s);
  bctx.lineTo(3 * s, 0);
  bctx.closePath();
  bctx.fill();
  bctx.strokeStyle = '#475569';
  bctx.lineWidth = Math.max(1, 1.2 * s);
  bctx.stroke();

  // Pauldrons & Vanguard crest head
  bctx.fillStyle = trimHex;
  bctx.fillRect(-10 * s + lean * 0.4, -35 * s, 20 * s, 3.2 * s);
  bctx.fillStyle = '#0f121b';
  bctx.beginPath();
  bctx.arc(lean * 0.5, -42.5 * s, 6.2 * s, 0, Math.PI * 2);
  bctx.fill();
  bctx.strokeStyle = trimHex;
  bctx.lineWidth = Math.max(1.1, 1.2 * s);
  bctx.stroke();

  // Citadel Blade
  bctx.strokeStyle = steelHex;
  bctx.lineWidth = Math.max(1.5, 2.2 * s);
  bctx.beginPath();
  if (pose === 'search') {
    bctx.moveTo(8 * s, -24 * s);
    bctx.lineTo(30 * s, -14 * s);
  } else {
    bctx.moveTo(11 * s, -28 * s);
    bctx.lineTo(19 * s, 2 * s);
  }
  bctx.stroke();

  // Sahra Ribbon tied to blade hilt
  bctx.fillStyle = '#ef4444';
  bctx.fillRect(7 * s, -23 * s, 4.5 * s, 2.4 * s);

  bctx.restore();
}

function drawPainterlyCitadelMasonry(bctx, W, H, gateCx, groundY, s, rng, accentHex) {
  const spireSpecs = [
    { x: gateCx - 380 * s, w: 52 * s, h: 225 * s, col: '#0a0c13' },
    { x: gateCx - 292 * s, w: 68 * s, h: 300 * s, col: '#0d1018' },
    { x: gateCx - 202 * s, w: 86 * s, h: 375 * s, col: '#111520' },
    { x: gateCx + 202 * s, w: 86 * s, h: 375 * s, col: '#111520' },
    { x: gateCx + 292 * s, w: 68 * s, h: 300 * s, col: '#0d1018' },
    { x: gateCx + 380 * s, w: 52 * s, h: 225 * s, col: '#0a0c13' },
  ];

  const glyphs = ['░', '▒', '▓', '║', '┼', '─', '▫', '▪'];
  bctx.save();
  bctx.font = `${Math.max(8, Math.round(10 * s))}px "JetBrains Mono", ui-monospace, monospace`;
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';

  // Flanking Gothic-Sci-Fi Flying Buttresses connecting inner spires to the Citadel Keep
  bctx.strokeStyle = 'rgba(138, 103, 48, 0.38)';
  bctx.lineWidth = Math.max(1.2, 2.2 * s);
  for (const dir of [-1, 1]) {
    bctx.beginPath();
    bctx.moveTo(gateCx + dir * 124 * s, groundY - 250 * s);
    bctx.quadraticCurveTo(gateCx + dir * 168 * s, groundY - 210 * s, gateCx + dir * 202 * s, groundY - 140 * s);
    bctx.moveTo(gateCx + dir * 124 * s, groundY - 175 * s);
    bctx.quadraticCurveTo(gateCx + dir * 168 * s, groundY - 135 * s, gateCx + dir * 202 * s, groundY - 78 * s);
    bctx.stroke();
  }

  for (const sp of spireSpecs) {
    const topY = groundY - sp.h;
    bctx.fillStyle = sp.col;
    bctx.beginPath();
    bctx.moveTo(sp.x, topY - 42 * s);
    bctx.lineTo(sp.x + sp.w * 0.5, topY);
    bctx.lineTo(sp.x + sp.w * 0.62, groundY);
    bctx.lineTo(sp.x - sp.w * 0.62, groundY);
    bctx.lineTo(sp.x - sp.w * 0.5, topY);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = 'rgba(138, 103, 48, 0.38)';
    bctx.lineWidth = Math.max(1, 1.1 * s);
    bctx.stroke();

    // Vertical engineered sci-fi crystal channel
    bctx.strokeStyle = 'rgba(56, 189, 248, 0.21)';
    bctx.beginPath();
    bctx.moveTo(sp.x, topY + 12 * s);
    bctx.lineTo(sp.x, groundY - 12 * s);
    bctx.stroke();

    bctx.fillStyle = accentHex;
    for (let wy = topY + 42 * s; wy < groundY - 64 * s; wy += 60 * s) {
      bctx.globalAlpha = 0.32 + rng() * 0.22;
      bctx.fillRect(sp.x - 2.2 * s, wy, 4.4 * s, 16 * s);
    }
    bctx.globalAlpha = 1;

    for (let gy = topY + 18 * s; gy < groundY - 10 * s; gy += 15 * s) {
      for (let gx = sp.x - sp.w * 0.36; gx <= sp.x + sp.w * 0.36; gx += 12 * s) {
        if (rng() < 0.48) {
          bctx.fillStyle = rng() < 0.26 ? 'rgba(212, 169, 56, 0.18)' : 'rgba(148, 163, 184, 0.15)';
          bctx.fillText(glyphs[Math.floor(rng() * glyphs.length)], gx, gy);
        }
      }
    }
  }

  // Central Monumental Citadel Keep (keeps crown cleanly below astrolabe's 5 Sign orbs)
  const archW = 248 * s;
  const archH = 342 * s;
  const archTopY = groundY - archH;

  bctx.fillStyle = '#121521';
  bctx.beginPath();
  bctx.moveTo(gateCx - archW * 0.62, groundY);
  bctx.lineTo(gateCx - archW * 0.56, archTopY + 56 * s);
  bctx.lineTo(gateCx, archTopY - 24 * s);
  bctx.lineTo(gateCx + archW * 0.56, archTopY + 56 * s);
  bctx.lineTo(gateCx + archW * 0.62, groundY);
  bctx.closePath();
  bctx.fill();
  bctx.strokeStyle = '#9a7334';
  bctx.lineWidth = Math.max(1.3, 2 * s);
  bctx.stroke();

  // Inner chamfered threshold doorway
  const innerW = archW * 0.54;
  const innerTopY = archTopY + 62 * s;
  bctx.fillStyle = '#05070c';
  bctx.beginPath();
  bctx.moveTo(gateCx - innerW * 0.56, groundY);
  bctx.lineTo(gateCx - innerW * 0.52, innerTopY + 46 * s);
  bctx.lineTo(gateCx, innerTopY);
  bctx.lineTo(gateCx + innerW * 0.52, innerTopY + 46 * s);
  bctx.lineTo(gateCx + innerW * 0.56, groundY);
  bctx.closePath();
  bctx.fill();
  bctx.strokeStyle = '#d4a938';
  bctx.lineWidth = Math.max(1.3, 1.9 * s);
  bctx.stroke();

  // Mirror-rift fissure
  const slitGrad = bctx.createLinearGradient(gateCx, innerTopY + 14 * s, gateCx, groundY);
  slitGrad.addColorStop(0, 'rgba(56, 189, 248, 0.78)');
  slitGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.28)');
  slitGrad.addColorStop(1, 'rgba(212, 169, 56, 0.45)');
  bctx.fillStyle = slitGrad;
  bctx.fillRect(gateCx - 11 * s, innerTopY + 20 * s, 22 * s, groundY - (innerTopY + 20 * s));

  const gateAscii = [
    '        .::  /\\  ::.        ',
    '    .-===-  /||\\  -===-.    ',
    '   /  .::  /_||_\\  ::.  \\   ',
    '  |  :::  | (◇ ◇) |  :::  |  ',
    '  |  :::  | / || \\|  :::  |  ',
    '  |  :::  |/  ||  \\  :::  |  ',
    '   \\  ::  |___||___|  :: /   ',
    '    \'-===-.\\  ||  /.-===-   ',
    '          \':::||:::\'         ',
    '              ||             ',
  ];
  drawAsciiBand(
    bctx,
    gateAscii,
    gateCx,
    innerTopY + 56 * s,
    17 * s,
    'rgba(246, 224, 142, 0.68)',
    `600 ${Math.max(8, Math.round(11 * s))}px "JetBrains Mono", ui-monospace, monospace`
  );

  // Twin Iron Braziers
  for (const dir of [-1, 1]) {
    const bx = gateCx + dir * (innerW * 0.78);
    const by = groundY - 4 * s;
    bctx.fillStyle = '#1b1d27';
    bctx.fillRect(bx - 10 * s, by - 25 * s, 20 * s, 25 * s);
    bctx.strokeStyle = '#8a6730';
    bctx.lineWidth = Math.max(1, 1.2 * s);
    bctx.strokeRect(bx - 10 * s, by - 25 * s, 20 * s, 25 * s);
    const fGrad = bctx.createRadialGradient(bx, by - 32 * s, 2 * s, bx, by - 32 * s, 66 * s);
    fGrad.addColorStop(0, 'rgba(251, 191, 36, 0.56)');
    fGrad.addColorStop(0.38, 'rgba(239, 68, 68, 0.24)');
    fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    bctx.fillStyle = fGrad;
    bctx.beginPath();
    bctx.arc(bx, by - 32 * s, 66 * s, 0, Math.PI * 2);
    bctx.fill();
    bctx.fillStyle = '#fef08a';
    bctx.beginPath();
    bctx.moveTo(bx - 7 * s, by - 25 * s);
    bctx.lineTo(bx, by - 45 * s);
    bctx.lineTo(bx + 7 * s, by - 25 * s);
    bctx.closePath();
    bctx.fill();
  }

  // Stepped Citadel block seams
  bctx.strokeStyle = 'rgba(212, 169, 56, 0.16)';
  bctx.lineWidth = 1;
  for (let rowY = archTopY + 64 * s; rowY < groundY; rowY += 26 * s) {
    bctx.beginPath();
    bctx.moveTo(gateCx - archW * 0.54, rowY);
    bctx.lineTo(gateCx - innerW * 0.54, rowY);
    bctx.moveTo(gateCx + innerW * 0.54, rowY);
    bctx.lineTo(gateCx + archW * 0.54, rowY);
    bctx.stroke();
  }

  bctx.restore();
}

function drawFlagstonesAndSinkholeRim(bctx, W, H, gateCx, groundY, s, rng) {
  bctx.save();
  const floorGrad = bctx.createLinearGradient(0, groundY, 0, H);
  floorGrad.addColorStop(0, '#10141f');
  floorGrad.addColorStop(0.45, '#090b10');
  floorGrad.addColorStop(1, '#040508');
  bctx.fillStyle = floorGrad;
  bctx.fillRect(0, groundY, W, H - groundY);

  bctx.strokeStyle = 'rgba(138, 103, 48, 0.24)';
  bctx.lineWidth = 1;
  for (let i = -10; i <= 10; i++) {
    bctx.beginPath();
    bctx.moveTo(gateCx + i * 38 * s, groundY);
    bctx.lineTo(gateCx + i * 118 * s, H);
    bctx.stroke();
  }
  for (let ry = groundY + 18 * s, step = 18 * s; ry < H; ry += step, step *= 1.24) {
    bctx.beginPath();
    bctx.moveTo(0, ry);
    bctx.lineTo(W, ry);
    bctx.stroke();
  }

  const refGrad = bctx.createLinearGradient(gateCx, groundY, gateCx, H);
  refGrad.addColorStop(0, 'rgba(56, 189, 248, 0.26)');
  refGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.05)');
  refGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  bctx.fillStyle = refGrad;
  bctx.beginPath();
  bctx.moveTo(gateCx - 15 * s, groundY);
  bctx.lineTo(gateCx + 15 * s, groundY);
  bctx.lineTo(gateCx + 48 * s, H);
  bctx.lineTo(gateCx - 48 * s, H);
  bctx.closePath();
  bctx.fill();

  // Foreground jagged chasm floor rim
  bctx.fillStyle = '#040507';
  bctx.beginPath();
  bctx.moveTo(0, H);
  bctx.lineTo(0, H - 56 * s);
  bctx.lineTo(W * 0.24, H - 42 * s);
  bctx.lineTo(W * 0.34, H - 20 * s);
  bctx.lineTo(W * 0.50, H - 14 * s);
  bctx.lineTo(W * 0.68, H - 28 * s);
  bctx.lineTo(W * 0.86, H - 48 * s);
  bctx.lineTo(W, H - 64 * s);
  bctx.lineTo(W, H);
  bctx.closePath();
  bctx.fill();

  // Upper cavern sinkhole ceiling rim hinting Happi descended from above
  bctx.fillStyle = 'rgba(4, 5, 9, 0.90)';
  bctx.beginPath();
  bctx.moveTo(W * 0.20, 0);
  bctx.lineTo(W * 0.38, 28 * s);
  bctx.lineTo(W * 0.48, 10 * s);
  bctx.lineTo(W * 0.72, 8 * s);
  bctx.lineTo(W * 0.84, 30 * s);
  bctx.lineTo(W, 14 * s);
  bctx.lineTo(W, 0);
  bctx.closePath();
  bctx.fill();

  bctx.font = `${Math.max(8, Math.round(10 * s))}px "JetBrains Mono", ui-monospace, monospace`;
  bctx.fillStyle = 'rgba(212, 169, 56, 0.18)';
  for (let i = 0; i < 46; i++) {
    const px = rng() * W;
    const py = groundY + 10 * s + rng() * (H - groundY - 34 * s);
    bctx.fillText(i % 3 === 0 ? '░' : (i % 3 === 1 ? '◇' : '─'), px, py);
  }
  bctx.restore();
}

function bakeSkyAndStars(bctx, W, H, focalX, focalY, s, rng, accentRgb = '56, 189, 248') {
  const sky = bctx.createRadialGradient(focalX, focalY, 20 * s, focalX, focalY, Math.max(W, H) * 0.85);
  sky.addColorStop(0, `rgba(${accentRgb}, 0.17)`);
  sky.addColorStop(0.32, '#131624');
  sky.addColorStop(0.72, '#090b12');
  sky.addColorStop(1, '#050609');
  bctx.fillStyle = sky;
  bctx.fillRect(0, 0, W, H);

  const glyphs = ['.', '·', '✦', '✧', '+', '°'];
  bctx.font = `${Math.max(8, Math.round(10 * s))}px "JetBrains Mono", ui-monospace, monospace`;
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  for (let i = 0; i < 120; i++) {
    const sx = rng() * W;
    const sy = rng() * H * 0.72;
    const bright = rng();
    bctx.fillStyle = bright > 0.85 ? 'rgba(246, 224, 142, 0.48)' : 'rgba(148, 163, 184, 0.22)';
    bctx.fillText(glyphs[Math.floor(rng() * glyphs.length)], sx, sy);
  }
}

function bakeTitleScene(bctx, W, H) {
  const s = Math.min(W / 1280, H / 720);
  const rng = createSceneRng(20261220);
  const gateCx = Math.round(W * 0.65);
  const groundY = Math.round(H * 0.72);
  const astrolabeY = Math.round(H * 0.34);

  bakeSkyAndStars(bctx, W, H, gateCx, astrolabeY, s, rng, '56, 189, 248');
  drawAstrolabeArcs(bctx, gateCx, astrolabeY, 212 * s, s);
  drawPainterlyCitadelMasonry(bctx, W, H, gateCx, groundY, s, rng, '#38bdf8');
  drawFlagstonesAndSinkholeRim(bctx, W, H, gateCx, groundY, s, rng);

  drawHappiFigure(bctx, gateCx - 118 * s, groundY + 62 * s, s * 1.18, { pose: 'stand' });

  const leftShade = bctx.createLinearGradient(0, 0, W * 0.45, 0);
  leftShade.addColorStop(0, 'rgba(4, 5, 8, 0.88)');
  leftShade.addColorStop(0.62, 'rgba(5, 6, 10, 0.56)');
  leftShade.addColorStop(1, 'rgba(5, 6, 10, 0)');
  bctx.fillStyle = leftShade;
  bctx.fillRect(0, 0, W * 0.45, H);
}

function bakeBeat1SahraMissing(bctx, W, H) {
  const s = Math.min(W / 1280, H / 720);
  const rng = createSceneRng(101);
  const cx = Math.round(W * 0.5);
  const groundY = Math.round(H * 0.58);
  bakeSkyAndStars(bctx, W, H, cx, H * 0.28, s, rng, '239, 68, 68');

  // Distant broken stone monoliths framing the barren ash plain
  for (const dx of [-360, -240, 260, 390]) {
    const mx = cx + dx * s;
    const mh = (65 + (Math.abs(dx) % 50)) * s;
    bctx.fillStyle = '#0e111a';
    bctx.fillRect(mx - 14 * s, groundY - mh, 28 * s, mh);
    bctx.strokeStyle = 'rgba(138, 103, 48, 0.25)';
    bctx.strokeRect(mx - 14 * s, groundY - mh, 28 * s, mh);
  }

  // Pale eclipsed crescent moon
  bctx.save();
  bctx.fillStyle = '#e7d9b4';
  bctx.beginPath();
  bctx.arc(cx, H * 0.21, 48 * s, 0, Math.PI * 2);
  bctx.fill();
  bctx.fillStyle = '#090b12';
  bctx.beginPath();
  bctx.arc(cx + 15 * s, H * 0.20, 44 * s, 0, Math.PI * 2);
  bctx.fill();
  bctx.restore();

  const floor = bctx.createLinearGradient(0, groundY, 0, H);
  floor.addColorStop(0, '#16141d');
  floor.addColorStop(1, '#050508');
  bctx.fillStyle = floor;
  bctx.fillRect(0, groundY, W, H - groundY);

  // Subtle horizontal ash drift ASCII strokes across horizon
  bctx.font = `${Math.max(9, Math.round(11 * s))}px "JetBrains Mono", monospace`;
  bctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
  for (let i = 0; i < 40; i++) {
    bctx.fillText(i % 2 === 0 ? '░▒░' : '──', rng() * W, groundY + 4 * s + rng() * 54 * s);
  }

  // Broken obsidian cairn & Sahra's ribbon
  bctx.fillStyle = '#1b1f2c';
  bctx.beginPath();
  bctx.moveTo(cx - 26 * s, groundY + 12 * s);
  bctx.lineTo(cx - 18 * s, groundY - 88 * s);
  bctx.lineTo(cx + 6 * s, groundY - 102 * s);
  bctx.lineTo(cx + 22 * s, groundY - 70 * s);
  bctx.lineTo(cx + 28 * s, groundY + 12 * s);
  bctx.closePath();
  bctx.fill();
  bctx.strokeStyle = '#8a6730';
  bctx.lineWidth = Math.max(1.2, 1.8 * s);
  bctx.stroke();

  const rGrad = bctx.createRadialGradient(cx + 14 * s, groundY - 74 * s, 4 * s, cx + 14 * s, groundY - 74 * s, 96 * s);
  rGrad.addColorStop(0, 'rgba(239, 68, 68, 0.34)');
  rGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  bctx.fillStyle = rGrad;
  bctx.beginPath();
  bctx.arc(cx + 14 * s, groundY - 74 * s, 96 * s, 0, Math.PI * 2);
  bctx.fill();

  bctx.strokeStyle = '#ef4444';
  bctx.lineWidth = Math.max(2, 3.2 * s);
  bctx.beginPath();
  bctx.moveTo(cx + 12 * s, groundY - 76 * s);
  bctx.bezierCurveTo(cx + 64 * s, groundY - 94 * s, cx + 112 * s, groundY - 62 * s, cx + 168 * s, groundY - 84 * s);
  bctx.stroke();
  bctx.strokeStyle = '#fca5a5';
  bctx.lineWidth = Math.max(1, 1.2 * s);
  bctx.beginPath();
  bctx.moveTo(cx + 12 * s, groundY - 76 * s);
  bctx.bezierCurveTo(cx + 58 * s, groundY - 62 * s, cx + 104 * s, groundY - 86 * s, cx + 146 * s, groundY - 68 * s);
  bctx.stroke();

  bctx.fillStyle = 'rgba(203, 213, 225, 0.24)';
  for (let i = 0; i < 6; i++) {
    bctx.fillRect(cx + (42 + i * 32) * s, groundY + (18 + (i % 2) * 8) * s, 11 * s, 5 * s);
  }
  drawAsciiBand(bctx, ['░▒▓  SAHRA · TRAIL FRACTURED  ▓▒░'], cx, groundY - 126 * s, 16 * s, 'rgba(248, 113, 113, 0.52)', `700 ${Math.max(10, Math.round(12 * s))}px "JetBrains Mono", monospace`);
}

function bakeBeat2HappiSearches(bctx, W, H) {
  const s = Math.min(W / 1280, H / 720);
  const rng = createSceneRng(202);
  const cx = Math.round(W * 0.5);
  const groundY = Math.round(H * 0.57);
  bakeSkyAndStars(bctx, W, H, cx, H * 0.32, s, rng, '212, 169, 56');

  // Ruined threshold pillars + engraved ASCII masonry
  bctx.fillStyle = '#11131d';
  bctx.fillRect(W * 0.16, groundY - 180 * s, 46 * s, 180 * s);
  bctx.fillRect(W * 0.78, groundY - 135 * s, 54 * s, 135 * s);
  bctx.strokeStyle = 'rgba(212, 169, 56, 0.34)';
  bctx.strokeRect(W * 0.16, groundY - 180 * s, 46 * s, 180 * s);
  bctx.strokeRect(W * 0.78, groundY - 135 * s, 54 * s, 135 * s);

  bctx.fillStyle = '#0c0e15';
  bctx.fillRect(0, groundY, W, H - groundY);

  // Perspective surface flagstones & fissure fracture lines
  bctx.strokeStyle = 'rgba(138, 103, 48, 0.22)';
  for (let i = -8; i <= 8; i++) {
    bctx.beginPath();
    bctx.moveTo(cx + i * 50 * s, groundY);
    bctx.lineTo(cx + i * 115 * s, H);
    bctx.stroke();
  }

  // Deep sinkhole chasm cracking open right ahead of Happi
  bctx.fillStyle = '#020305';
  bctx.beginPath();
  bctx.moveTo(cx + 22 * s, groundY + 12 * s);
  bctx.lineTo(cx + 235 * s, groundY + 2 * s);
  bctx.lineTo(cx + 275 * s, H);
  bctx.lineTo(cx + 8 * s, H);
  bctx.closePath();
  bctx.fill();
  bctx.strokeStyle = '#38bdf8';
  bctx.lineWidth = Math.max(1.3, 1.9 * s);
  bctx.beginPath();
  bctx.moveTo(cx + 22 * s, groundY + 12 * s);
  bctx.lineTo(cx + 235 * s, groundY + 2 * s);
  bctx.stroke();

  drawAsciiBand(bctx, ['░▒▓  CRUST GIVES WAY  ▓▒░'], cx + 132 * s, groundY + 28 * s, 14 * s, 'rgba(56, 189, 248, 0.42)', `700 ${Math.max(9, Math.round(10 * s))}px "JetBrains Mono", monospace`);

  const glow = bctx.createRadialGradient(cx - 48 * s, groundY - 26 * s, 8 * s, cx - 48 * s, groundY - 26 * s, 170 * s);
  glow.addColorStop(0, 'rgba(246, 224, 142, 0.34)');
  glow.addColorStop(0.5, 'rgba(212, 169, 56, 0.10)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  bctx.fillStyle = glow;
  bctx.beginPath();
  bctx.arc(cx - 48 * s, groundY - 26 * s, 170 * s, 0, Math.PI * 2);
  bctx.fill();

  drawHappiFigure(bctx, cx - 54 * s, groundY + 12 * s, s * 1.42, { pose: 'search' });
}

function bakeBeat3FallIntoHole(bctx, W, H) {
  const s = Math.min(W / 1280, H / 720);
  const rng = createSceneRng(303);
  const cx = Math.round(W * 0.5);

  const shaft = bctx.createRadialGradient(cx, H * 0.72, 22 * s, cx, H * 0.44, Math.max(W, H) * 0.70);
  shaft.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
  shaft.addColorStop(0.32, '#0d1322');
  shaft.addColorStop(0.75, '#07080e');
  shaft.addColorStop(1, '#030407');
  bctx.fillStyle = shaft;
  bctx.fillRect(0, 0, W, H);

  for (const side of [-1, 1]) {
    bctx.fillStyle = '#090b12';
    bctx.beginPath();
    bctx.moveTo(side < 0 ? 0 : W, 0);
    for (let y = 0; y <= H; y += 36 * s) {
      const inset = (240 + Math.sin(y * 0.024 + side) * 34 + (y / H) * 110) * s;
      bctx.lineTo(side < 0 ? inset : W - inset, y);
    }
    bctx.lineTo(side < 0 ? 0 : W, H);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = 'rgba(138, 103, 48, 0.46)';
    bctx.lineWidth = 1.5;
    bctx.stroke();

    bctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    const cxEdge = side < 0 ? 185 * s : W - 185 * s;
    bctx.beginPath();
    bctx.moveTo(cxEdge, 0);
    bctx.lineTo(side < 0 ? 290 * s : W - 290 * s, H);
    bctx.stroke();
  }

  bctx.font = `${Math.max(9, Math.round(11 * s))}px "JetBrains Mono", monospace`;
  bctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
  for (let i = 0; i < 56; i++) {
    const rx = cx + (rng() - 0.5) * 340 * s;
    const ry = rng() * H * 0.72;
    bctx.fillText(i % 3 === 0 ? '║' : (i % 3 === 1 ? '│' : '▒'), rx, ry);
  }

  // Distant Citadel threshold gleam visible well above dialogue card
  bctx.fillStyle = 'rgba(212, 169, 56, 0.58)';
  bctx.fillRect(cx - 32 * s, H * 0.65, 64 * s, 4 * s);
  bctx.fillStyle = '#38bdf8';
  bctx.fillRect(cx - 7 * s, H * 0.60, 14 * s, 32 * s);

  drawHappiFigure(bctx, cx, H * 0.35, s * 1.42, { pose: 'fall' });
}

function bakeBeat4CitadelArrival(bctx, W, H) {
  const s = Math.min(W / 1280, H / 720);
  const rng = createSceneRng(404);
  const gateCx = Math.round(W * 0.5);
  // Lifted cleanly above bottom-docked chronicle bar so Happi + Gate are 100% unobstructed
  const groundY = Math.round(H * 0.57);
  const astrolabeY = Math.round(H * 0.24);

  bakeSkyAndStars(bctx, W, H, gateCx, astrolabeY, s * 0.9, rng, '212, 169, 56');
  drawAstrolabeArcs(bctx, gateCx, astrolabeY, 154 * s, s * 0.88);
  drawPainterlyCitadelMasonry(bctx, W, H, gateCx, groundY, s * 0.86, rng, '#d4a938');
  drawFlagstonesAndSinkholeRim(bctx, W, H, gateCx, groundY, s * 0.86, rng);
  drawHappiFigure(bctx, gateCx - 66 * s, groundY + 34 * s, s * 1.15, { pose: 'stand' });
}

function getBakedSceneCanvas(variant, W, H) {
  const key = `${variant}:${W}:${H}`;
  const cached = cacheGet(key);
  if (cached) return cached;

  const off = makeOffscreenCanvas(W, H);
  if (!off) return null;
  const bctx = off.getContext('2d');
  if (!bctx) return null;

  if (variant === 'beat_1_sahra_missing') bakeBeat1SahraMissing(bctx, W, H);
  else if (variant === 'beat_2_happi_searches') bakeBeat2HappiSearches(bctx, W, H);
  else if (variant === 'beat_3_fall_into_hole') bakeBeat3FallIntoHole(bctx, W, H);
  else if (variant === 'beat_4_citadel_arrival') bakeBeat4CitadelArrival(bctx, W, H);
  else bakeTitleScene(bctx, W, H);

  cacheSet(key, off);
  return off;
}

/**
 * Draw monumental Citadel Title or Opening Beat scene onto target Canvas2D.
 */
export function renderCitadelSceneCanvas(ctx, width, height, opts = {}) {
  if (!ctx || !width || !height) return false;
  const W = Math.max(320, Math.round(width));
  const H = Math.max(240, Math.round(height));
  const variant = opts.variant || 'title';
  const tick = Number(opts.tick) || 0;
  const reducedMotion = Boolean(opts.reducedMotion);

  const baked = getBakedSceneCanvas(variant, W, H);
  if (baked) {
    ctx.drawImage(baked, 0, 0, W, H);
  } else {
    ctx.fillStyle = '#070910';
    ctx.fillRect(0, 0, W, H);
  }

  if (!reducedMotion) {
    const s = Math.min(W / 1280, H / 720);
    const baseCx = variant === 'title' ? W * 0.65 : W * 0.5;
    const baseY = variant === 'beat_3_fall_into_hole' ? H * 0.66 : H * 0.57;
    for (let i = 0; i < 20; i++) {
      const seedX = ((i * 73) % 100) / 100 - 0.5;
      const phase = ((tick * (0.45 + (i % 5) * 0.12) + i * 29) % 140) / 140;
      const px = baseCx + seedX * 420 * s + Math.sin(tick * 0.03 + i) * 8 * s;
      const py = variant === 'beat_3_fall_into_hole'
        ? H - ((H * phase + i * 41) % H)
        : baseY - phase * 240 * s;
      const alpha = Math.sin(phase * Math.PI) * 0.65;
      if (alpha <= 0.05) continue;
      ctx.fillStyle = i % 3 === 0
        ? `rgba(56, 189, 248, ${alpha.toFixed(2)})`
        : `rgba(246, 224, 142, ${alpha.toFixed(2)})`;
      const sz = i % 4 === 0 ? 2.5 : 1.6;
      ctx.fillRect(px, py, sz, sz);
    }
  }
  return true;
}

export function clearCitadelSceneCache() {
  _SCENE_CACHE.clear();
}
