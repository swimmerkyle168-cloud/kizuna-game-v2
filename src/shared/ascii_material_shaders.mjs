/**
 * Ansenjeo-Grade Real-Time 2.5D-to-ASCII Material Shader Engine
 *
 * Pure ES module (Node + Browser safe), zero per-frame allocations in hot loops,
 * zero ctx.filter, zero ctx.shadowBlur, zero ctx.getImageData.
 *
 * Material classes:
 *  1. Stone & Architecture: clean structural/stipple ramp (' ·:;+=#▓') + directional edge strokes ('| / \ - _ [ ]')
 *     — eliminates random alphanumeric noise (t j x U L Z V f r) in walls, plates, and dungeon floors.
 *  2. Wind-Reactive Foliage, Moss & Cloaks: 60 Hz 2D wind field driving directional strokes ('v w / \ | \' ,').
 *  3. Polished Metal & Weapons: dynamic specular edge highlights ('* + / \ |') keyed to light dir & bladeFinish.
 *  4. Reflective Water & Mirror Portals: scrolling horizontal ripples ('~ ≈ - =') reflecting inverted flame/portal/actor colors.
 *  5. Dynamic Per-Cell Lighting & Atmospheric Particles: real-time radial light falloff + flicker modulating stone cell
 *     luminance & glyph density, multi-stage upward-advecting fire ('@ # %' -> '& S ) (' -> '^ ~ \' ·'), portal vortex runes,
 *     and 1-cell dark actor rim contour stamping so actors pop cleanly against bright VFX.
 */

export const STONE_STIPPLE_RAMP = ' ·:;+=#▓';
export const STONE_EDGE_GLYPHS = Object.freeze({
  VERTICAL: '|',
  HORIZONTAL: '-',
  UNDERSCORE: '_',
  DIAG_POS: '/',
  DIAG_NEG: '\\',
  LEFT_BRACKET: '[',
  RIGHT_BRACKET: ']',
});

export const FOLIAGE_WIND_GLYPHS = Object.freeze(['v', 'w', '/', '\\', '|', "'", ',']);
export const METAL_SPECULAR_GLYPHS = Object.freeze(['*', '+', '/', '\\', '|']);
export const WATER_RIPPLE_GLYPHS = Object.freeze(['~', '≈', '-', '=']);
export const FIRE_STAGE_GLYPHS = Object.freeze({
  CORE: ['@', '#', '%'],
  BODY: ['&', 'S', ')', '('],
  SPARK: ['^', '~', "'", '·'],
});
export const PORTAL_VORTEX_RUNES = Object.freeze(['◈', '✦', '✧', '◊', '※', '≈', '~', '·']);

const ALPHANUM_NOISE_RE = /^[a-zA-Z0-9]$/;
const ALLOWED_STRUCTURAL_RE = /^[ ·:;+=#▓|\/\\\-_\[\]\(\)\{\}\^~≈*'.,`<>♦✦✧◈◊※@%&]$/;

export const BLADE_FINISH_PROFILES = Object.freeze({
  citadel_steel: { baseHex: '#cbd5e1', specHex: '#f8fafc', rimHex: '#64748b', shininess: 1.0 },
  gilded_sun: { baseHex: '#eab308', specHex: '#fef9c3', rimHex: '#92400e', shininess: 1.18 },
  obsidian_ash: { baseHex: '#64748b', specHex: '#cbd5e1', rimHex: '#1e293b', shininess: 0.85 },
  frost_glass: { baseHex: '#38bdf8', specHex: '#e0f2fe', rimHex: '#0284c7', shininess: 1.25 },
  crimson_lacquer: { baseHex: '#f43f5e', specHex: '#ffe4e6', rimHex: '#881337', shininess: 1.12 },
});

/**
 * Deterministic fast hash -> [0, 1) with zero heap allocations.
 */
export function hashCell01(col, row, seed = 0) {
  let n = ((col | 0) * 374761393 + (row | 0) * 668265263 + (seed | 0) * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = (n ^ (n >>> 16)) >>> 0;
  return (n & 0xffff) / 65536;
}

/**
 * Map normalized luminance [0, 1] onto the Ansenjeo structural stone stipple ramp.
 */
export function sampleStoneStippleGlyph(lum01, edgeGradX = 0, edgeGradY = 0, col = 0, row = 0) {
  const gx = Math.abs(edgeGradX);
  const gy = Math.abs(edgeGradY);
  const gradMag = gx + gy;
  // Directional strokes strictly on high-gradient architectural edges
  if (gradMag > 0.36) {
    if (gx > gy * 1.45) {
      if (edgeGradX > 0 && (col & 3) === 0) return '[';
      if (edgeGradX < 0 && (col & 3) === 3) return ']';
      return '|';
    }
    if (gy > gx * 1.45) {
      return edgeGradY > 0 ? '_' : '-';
    }
    return (edgeGradX * edgeGradY >= 0) ? '\\' : '/';
  }
  const clamped = lum01 <= 0 ? 0 : (lum01 >= 1 ? 1 : lum01);
  const idx = Math.min(STONE_STIPPLE_RAMP.length - 1, Math.max(0, Math.floor(clamped * (STONE_STIPPLE_RAMP.length - 0.001))));
  return STONE_STIPPLE_RAMP[idx];
}

/**
 * Scrub alphanumeric noise ('t','j','x','U','L','Z','V','f','r', digits) from baked stone/architecture ASCII plates
 * and replace with luminance-matched clean structural/stipple or directional edge strokes.
 */
export function scrubStoneGlyph(rawGlyph, lum01 = 0.45, edgeGradX = 0, edgeGradY = 0, col = 0, row = 0) {
  if (!rawGlyph || rawGlyph === ' ') return ' ';
  const ch = String(rawGlyph).charAt(0);
  if (!ALPHANUM_NOISE_RE.test(ch) && ALLOWED_STRUCTURAL_RE.test(ch)) {
    // Keep clean structural strokes & stipple
    return ch === '.' ? '·' : ch;
  }
  return sampleStoneStippleGlyph(lum01, edgeGradX, edgeGradY, col, row);
}

/**
 * 60 Hz continuous 2D wind field (zero allocations).
 * Writes { vx, vy, gust } into `out` and returns `out`.
 */
const _windScratch = { vx: 0, vy: 0, gust: 0 };
export function sampleWindField2D(x, y, tick, out = _windScratch) {
  const t = tick * 0.045;
  const wave1 = Math.sin(x * 0.022 + y * 0.011 + t);
  const wave2 = Math.cos(x * 0.013 - y * 0.026 + t * 0.72);
  const gust = Math.max(0, Math.sin(t * 0.37 + x * 0.006)) * 0.65;
  out.vx = wave1 * 0.65 + wave2 * 0.35 + gust;
  out.vy = wave2 * 0.25 - gust * 0.18;
  out.gust = gust;
  return out;
}

/**
 * Shade wind-reactive foliage, moss, or hero/boss cloak cells with organic directional strokes.
 */
const _foliageScratch = { glyph: 'v', leanX: 0, shimmer: 0 };
export function shadeFoliageAsciiCell(x, y, tick, density01 = 0.65, out = _foliageScratch) {
  const w = sampleWindField2D(x, y, tick, _windScratch);
  const lean = w.vx;
  let glyph = '|';
  if (density01 < 0.25) {
    glyph = lean > 0.2 ? "'" : ',';
  } else if (lean > 0.42) {
    glyph = '/';
  } else if (lean < -0.42) {
    glyph = '\\';
  } else if (density01 > 0.72) {
    glyph = (Math.floor(x + y + tick * 0.08) & 1) === 0 ? 'w' : 'v';
  } else {
    glyph = Math.abs(lean) < 0.16 ? '|' : 'v';
  }
  out.glyph = glyph;
  out.leanX = lean;
  out.shimmer = 0.88 + Math.max(0, w.gust) * 0.26;
  return out;
}

/**
 * Shade polished metal / weapon edge highlights keyed to surface normal, light direction, and bladeFinish.
 */
const _metalScratch = { glyph: '|', colorHex: '#cbd5e1', specular: 0 };
export function shadeMetalSpecularGlyph(nx, ny, lightDirX, lightDirY, finishId = 'citadel_steel', out = _metalScratch) {
  const prof = BLADE_FINISH_PROFILES[finishId] || BLADE_FINISH_PROFILES.citadel_steel;
  const nLen = Math.hypot(nx, ny) || 1;
  const lLen = Math.hypot(lightDirX, lightDirY) || 1;
  const ux = nx / nLen;
  const uy = ny / nLen;
  const lx = lightDirX / lLen;
  const ly = lightDirY / lLen;
  const ndl = Math.max(0, ux * lx + uy * ly);
  const spec = Math.min(1, Math.pow(ndl, 3.2) * prof.shininess);
  let glyph = '|';
  if (spec >= 0.78) glyph = '*';
  else if (spec >= 0.56) glyph = '+';
  else if (Math.abs(ux) > Math.abs(uy) * 1.2) glyph = '|';
  else glyph = (ux * uy >= 0) ? '\\' : '/';

  out.glyph = glyph;
  out.specular = spec;
  out.colorHex = spec >= 0.62 ? prof.specHex : (ndl > 0.28 ? prof.baseHex : prof.rimHex);
  return out;
}

/**
 * Shade reflective water / mirror portal cells with scrolling horizontal wave ripples
 * reflecting inverted colors & luminance from nearby flames, portals, or standing actors.
 */
const _waterScratch = { glyph: '~', r: 40, g: 75, b: 120, colorHex: '#284b78', alpha: 0.75 };
export function shadeWaterReflectionCell(col, row, tick, srcR, srcG, srcB, srcLum01 = 0.5, out = _waterScratch) {
  const wavePhase = Math.sin(row * 0.55 + tick * 0.095 + Math.cos(col * 0.18 - tick * 0.04) * 1.6);
  const rippleIdx = Math.min(3, Math.max(0, Math.floor((wavePhase * 0.5 + 0.5) * 3.99)));
  const crest = wavePhase > 0.55 ? 1.24 : (wavePhase < -0.45 ? 0.74 : 0.96);
  const refl = Math.max(0.22, Math.min(1.15, (0.38 + srcLum01 * 0.72) * crest));
  // Subtle deep indigo water tint blended with reflected flame/portal/actor RGB
  const r = Math.min(255, Math.round(14 * 0.25 + srcR * 0.75 * refl));
  const g = Math.min(255, Math.round(28 * 0.25 + srcG * 0.75 * refl));
  const b = Math.min(255, Math.round(52 * 0.28 + srcB * 0.72 * refl));
  out.glyph = WATER_RIPPLE_GLYPHS[rippleIdx];
  out.r = r;
  out.g = g;
  out.b = b;
  out.colorHex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  out.alpha = Math.min(0.95, 0.42 + srcLum01 * 0.48);
  return out;
}

/**
 * Multi-stage upward-advecting Ansenjeo ASCII fire shader:
 *   Stage 0 (base core, normHeight < 0.34): '@ # %' (white-hot / golden)
 *   Stage 1 (curling body, 0.34..0.72):     '& S ) (' (amber / orange)
 *   Stage 2 (dissipating sparks, > 0.72):   '^ ~ \' ·' (crimson ember / ash spark)
 */
const _fireScratch = { glyph: '@', colorHex: '#fff3c4', stage: 0, alpha: 1 };
export function shadeAnsenjeoFireCell(normHeight, normX, tick, seed = 0, out = _fireScratch) {
  const advect = normHeight + ((tick * 0.065 + seed * 0.13) % 0.18) * 0.35;
  const h = Math.max(0, Math.min(1, advect));
  const sway = Math.sin(tick * 0.18 + normHeight * 6.0 + seed * 2.1);
  const radial = Math.abs(normX - sway * 0.18 * h);
  const heat = Math.max(0, 1 - h * 0.85 - radial * 0.55);

  if (h < 0.34 && heat > 0.42) {
    const idx = Math.floor(Math.abs(Math.sin(tick * 0.24 + seed + normX * 5)) * 3) % 3;
    out.glyph = FIRE_STAGE_GLYPHS.CORE[idx];
    out.colorHex = heat > 0.72 ? '#fffbeb' : '#fde047';
    out.stage = 0;
    out.alpha = 0.98;
  } else if (h < 0.72 && heat > 0.18) {
    const idx = Math.floor(Math.abs(Math.cos(tick * 0.19 + h * 7 + seed * 1.7)) * 4) % 4;
    out.glyph = FIRE_STAGE_GLYPHS.BODY[idx];
    out.colorHex = heat > 0.45 ? '#fb923c' : '#ea580c';
    out.stage = 1;
    out.alpha = 0.92 - (h - 0.34) * 0.45;
  } else {
    const idx = Math.floor(Math.abs(Math.sin(tick * 0.15 + h * 11 + seed * 3.1)) * 4) % 4;
    out.glyph = FIRE_STAGE_GLYPHS.SPARK[idx];
    out.colorHex = h < 0.88 ? '#ef4444' : '#fbbf24';
    out.stage = 2;
    out.alpha = Math.max(0.18, (1 - h) * 0.88);
  }
  return out;
}

/**
 * Swirling portal vortex rune picker (zero allocations).
 */
export function samplePortalVortexRune(angleRad, radiusNorm, tick) {
  const spiral = angleRad + radiusNorm * 4.2 - tick * 0.055;
  const idx = Math.abs(Math.floor(spiral * 2.1)) % PORTAL_VORTEX_RUNES.length;
  return PORTAL_VORTEX_RUNES[idx];
}

/**
 * Evaluate dynamic radial light falloff + flicker from a list of light sources at a world cell (wx, wy).
 * Light shape: { x, y, radius, r, g, b, intensity, seed? }
 * Zero allocations: writes directly into `out`.
 */
const _lightScratch = { addR: 0, addG: 0, addB: 0, boost: 0 };
export function evaluateRadialLightAtCell(wx, wy, lights, tick = 0, out = _lightScratch) {
  let addR = 0;
  let addG = 0;
  let addB = 0;
  let boost = 0;
  if (lights && lights.length > 0) {
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      if (!l || l.radius <= 0) continue;
      const dx = wx - l.x;
      const dy = wy - l.y;
      const d2 = dx * dx + dy * dy;
      const r2 = l.radius * l.radius;
      if (d2 >= r2) continue;
      const dist = Math.sqrt(d2);
      const falloff = 1 - dist / l.radius;
      const smooth = falloff * falloff;
      const seed = l.seed || i * 1.9;
      const flicker = l.flicker === false
        ? 1
        : (0.9 + 0.1 * Math.sin(tick * 0.17 + seed) + 0.05 * Math.sin(tick * 0.39 + seed * 2.3));
      const contrib = smooth * (l.intensity ?? 1) * flicker;
      addR += (l.r ?? 251) * contrib;
      addG += (l.g ?? 146) * contrib;
      addB += (l.b ?? 60) * contrib;
      boost += contrib;
    }
  }
  out.addR = Math.min(255, Math.round(addR));
  out.addG = Math.min(255, Math.round(addG));
  out.addB = Math.min(255, Math.round(addB));
  out.boost = Math.min(1.6, boost);
  return out;
}

/**
 * Crisp 1-cell dark actor rim contour cache (zero ctx.filter, zero ctx.shadowBlur, zero getImageData).
 * Uses `globalCompositeOperation = 'source-in'` once per sprite canvas into a WeakMap-cached dark silhouette
 * so actors pop crisply against fire, portals, and bright floor telegraphs at near-zero cost.
 */
const _rimSilhouetteCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

export function getDarkRimSilhouetteCanvas(srcCanvas, rimColor = '#04060c') {
  if (!srcCanvas || typeof document === 'undefined') return null;
  let perColor = _rimSilhouetteCache ? _rimSilhouetteCache.get(srcCanvas) : null;
  if (perColor && perColor[rimColor]) {
    return perColor[rimColor];
  }
  const w = srcCanvas.width || 0;
  const h = srcCanvas.height || 0;
  if (w <= 0 || h <= 0) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;
  g.imageSmoothingEnabled = false;
  g.drawImage(srcCanvas, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = rimColor;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  if (_rimSilhouetteCache) {
    if (!perColor) {
      perColor = Object.create(null);
      _rimSilhouetteCache.set(srcCanvas, perColor);
    }
    perColor[rimColor] = c;
  }
  return c;
}

/**
 * Draw a lightweight 4-neighbor orthogonal dark rim behind a sprite (zero per-frame allocs).
 * Capped at rimPx <= 1.0 and alpha <= 0.45 so already-baked sprites never stack a heavy double black halo.
 */
export function drawActorDarkRimContour(ctx, srcCanvas, dx, dy, dw, dh, rimPx = 1.0, alpha = 0.45, rimColor = '#03060a', skip = false) {
  if (skip || !ctx || !srcCanvas || typeof ctx.drawImage !== 'function') return false;
  const sil = getDarkRimSilhouetteCanvas(srcCanvas, rimColor);
  if (!sil) return false;
  const r = Math.max(0.5, Math.min(1.0, Number(rimPx) || 1.0));
  const safeA = Math.max(0, Math.min(0.45, Number(alpha) || 0.45));
  if (safeA <= 0.005) return false;
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * safeA;
  ctx.drawImage(sil, dx - r, dy, dw, dh);
  ctx.drawImage(sil, dx + r, dy, dw, dh);
  ctx.drawImage(sil, dx, dy - r, dw, dh);
  ctx.drawImage(sil, dx, dy + r, dw, dh);
  ctx.globalAlpha = prevAlpha;
  return true;
}

/**
 * HiDPI canvas sizing helper shared across Title, Cutscenes, Portraits, Hub, and Arena.
 */
export function configureHiDpiCanvas(canvas, cssW, cssH, maxDpr = 2) {
  if (!canvas) return { dpr: 1, width: cssW, height: cssH };
  const rawDpr = (typeof window !== 'undefined' && Number(window.devicePixelRatio)) || 1;
  const dpr = Math.max(1, Math.min(maxDpr, rawDpr));
  const targetW = Math.max(1, Math.round(cssW * dpr));
  const targetH = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (typeof ctx.setTransform === 'function') ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  }
  return { dpr, width: cssW, height: cssH, ctx };
}

export const ASCII_MAT_IDS = Object.freeze({
  VOID: 0,
  STONE: 1,
  FOLIAGE: 2,
  METAL: 3,
  LIQUID: 4,
  CLOTH: 5,
  EMISSIVE: 6,
});

const _DEPTH_NORMAL_DIR_CHARS = ['|', '/', '\\', '-', '_'];
const _DEPTH_NORMAL_LIQ_CHARS = ['~', '≈', '-', '='];
const _DEPTH_NORMAL_FOL_CHARS = [',', "'", ';', 'v', 'w', '/', '\\', '|'];

/**
 * Universal Lina/Frost-grade 3D Depth-Normal ASCII Shader.
 * Shared across environments (floors, cliffs, walls, shrines, pools) and articulated rigs/characters.
 * Writes crisp characters, 3-point sculpted RGB + deep dark-tinted cell under-fills to `outCells`
 * (or renders directly onto an offscreen canvas context `opts.ctx` when provided).
 * Zero allocations in inner loop when `outCells` / `opts.ctx` are reused.
 */
export function shadeDepthNormalAsciiGrid(
  depthBuf,
  normalXBuf,
  normalYBuf,
  normalZBuf,
  albedoBuf,
  materialBuf,
  cols,
  rows,
  opts = null
) {
  const nCells = cols * rows;
  const keyX = opts?.keyDirX ?? -0.45;
  const keyY = opts?.keyDirY ?? -0.58;
  const keyZ = opts?.keyDirZ ?? 0.68;
  const rimX = opts?.rimDirX ?? 0.55;
  const rimY = opts?.rimDirY ?? -0.32;
  const rimZ = opts?.rimDirZ ?? 0.77;
  const keyRgb = opts?.keyRgb || [1.0, 0.96, 0.88];
  const rimRgb = opts?.rimRgb || [0.44, 0.74, 1.0];
  const ambRgb = opts?.ambRgb || [0.16, 0.20, 0.30];
  const edgeThr = opts?.edgeThreshold ?? 0.28;
  const underAlpha = opts?.underAlpha ?? 0.90;
  const isFloorTile = Boolean(opts?.isFloorTile);
  const cellW = opts?.cellW ?? 4;
  const cellH = opts?.cellH ?? 4;
  const tick = Number(opts?.tick) || 0;
  const ctx = opts?.ctx || null;
  const out = opts?.outCells || null;

  if (ctx) {
    if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
    const fPx = Math.max(4, Math.round(opts?.fontPx ?? cellH * 1.15));
    ctx.font = `700 ${fPx}px "JetBrains Mono", Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
  }

  let written = 0;
  for (let y = 0; y < rows; y++) {
    const py = (y + 0.5) * cellH;
    const yUp = y > 0 ? y - 1 : 0;
    const yDn = y < rows - 1 ? y + 1 : rows - 1;
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const mat = materialBuf ? materialBuf[i] : ASCII_MAT_IDS.STONE;
      if (mat === ASCII_MAT_IDS.VOID) continue;

      const dC = depthBuf[i];
      const xL = x > 0 ? x - 1 : 0;
      const xR = x < cols - 1 ? x + 1 : cols - 1;
      const iL = y * cols + xL;
      const iR = y * cols + xR;
      const iU = yUp * cols + x;
      const iD = yDn * cols + x;
      const dDx = depthBuf[iR] - depthBuf[iL];
      const dDy = depthBuf[iD] - depthBuf[iU];

      const nx = normalXBuf[i];
      const ny = normalYBuf[i];
      const nz = normalZBuf[i];
      const nDx = Math.abs(normalXBuf[iR] - normalXBuf[iL]) +
                  Math.abs(normalYBuf[iR] - normalYBuf[iL]);
      const nDy = Math.abs(normalXBuf[iD] - normalXBuf[iU]) +
                  Math.abs(normalZBuf[iD] - normalZBuf[iU]);
      const minNormDot = Math.min(
        nx * normalXBuf[iL] + ny * normalYBuf[iL] + nz * normalZBuf[iL],
        nx * normalXBuf[iR] + ny * normalYBuf[iR] + nz * normalZBuf[iR],
        nx * normalXBuf[iU] + ny * normalYBuf[iU] + nz * normalZBuf[iU],
        nx * normalXBuf[iD] + ny * normalYBuf[iD] + nz * normalZBuf[iD]
      );

      const edgeMag = Math.abs(dDx) * 1.45 + Math.abs(dDy) * 1.45 + (nDx + nDy) * 0.65 + (isFloorTile ? 0 : Math.max(0, 0.72 - minNormDot) * 1.35);
      const creviceAo = (!isFloorTile && minNormDot < 0.72) ? Math.max(0.56, 1.0 - (0.72 - minNormDot) * 0.85) : 1.0;
      const keyDot = Math.max(0, nx * keyX + ny * keyY + nz * keyZ);
      const rimDot = Math.max(0, Math.pow(Math.max(0, nx * rimX + ny * rimY + nz * rimZ), 1.8));
      const isMetal = mat === ASCII_MAT_IDS.METAL;
      const isLiquid = mat === ASCII_MAT_IDS.LIQUID;
      const rawSpec = (isMetal || isLiquid)
        ? Math.pow(Math.max(0, nz * 0.72 + keyDot * 0.55), isMetal ? 5.2 : 6.0)
        : 0;
      const waveCrest = isLiquid ? (0.25 + 0.75 * Math.max(0, Math.sin(y * 0.72 + x * 0.19))) : 1.0;
      const spec = isLiquid ? (rawSpec * 0.16 * waveCrest) : rawSpec;

      const ai = i * 3;
      const aR = albedoBuf[ai];
      const aG = albedoBuf[ai + 1];
      const aB = albedoBuf[ai + 2];

      let lr = ambRgb[0] + keyDot * keyRgb[0] + rimDot * 0.42 * rimRgb[0];
      let lg = ambRgb[1] + keyDot * keyRgb[1] + rimDot * 0.42 * rimRgb[1];
      let lb = ambRgb[2] + keyDot * keyRgb[2] + rimDot * 0.42 * rimRgb[2];
      if (mat === ASCII_MAT_IDS.EMISSIVE) {
        lr = Math.max(lr, 1.15); lg = Math.max(lg, 1.15); lb = Math.max(lb, 1.15);
      }

      const floorShadeMul = isFloorTile ? 0.84 : creviceAo;
      const r = Math.min(255, Math.max(0, Math.round((aR * lr + spec * (isLiquid ? 110 : 185)) * floorShadeMul)));
      const g = Math.min(255, Math.max(0, Math.round((aG * lg + spec * (isLiquid ? 150 : 190)) * floorShadeMul)));
      const b = Math.min(255, Math.max(0, Math.round((aB * lb + spec * (isLiquid ? 210 : 205)) * floorShadeMul)));
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

      let ch;
      if (edgeMag > edgeThr && mat !== ASCII_MAT_IDS.LIQUID && !isFloorTile) {
        const ax = Math.abs(dDx) + nDx * 0.45;
        const ay = Math.abs(dDy) + nDy * 0.45;
        if (ax > ay * 1.35) ch = _DEPTH_NORMAL_DIR_CHARS[0]; // '|'
        else if (ay > ax * 1.35) ch = dDy > 0 ? _DEPTH_NORMAL_DIR_CHARS[4] : _DEPTH_NORMAL_DIR_CHARS[3]; // '_' or '-'
        else ch = (dDx * dDy >= 0) ? _DEPTH_NORMAL_DIR_CHARS[2] : _DEPTH_NORMAL_DIR_CHARS[1]; // '\' or '/'
      } else if (mat === ASCII_MAT_IDS.LIQUID) {
        const w = Math.sin(y * 0.72 + tick * 0.08 + Math.cos(x * 0.25) * 1.4);
        ch = _DEPTH_NORMAL_LIQ_CHARS[Math.min(3, Math.max(0, Math.floor((w * 0.5 + 0.5) * 3.99)))];
      } else if (mat === ASCII_MAT_IDS.FOLIAGE || mat === ASCII_MAT_IDS.CLOTH) {
        const w = Math.sin(x * 0.35 + y * 0.22 + tick * 0.07);
        const idxF = Math.min(7, Math.max(0, Math.floor((lum * 0.65 + (w * 0.25 + 0.25)) * 7.5)));
        ch = _DEPTH_NORMAL_FOL_CHARS[idxF];
      } else if (spec > 0.55) {
        ch = spec > 0.78 ? '*' : '+';
      } else if (isFloorTile && mat === ASCII_MAT_IDS.STONE) {
        // Calm sparse stone ground stipples (' ', '·', '.', ':', ';') so arena floor stays subordinate to vertical props & fighters
        const seamCue = (Math.abs(dDx) + Math.abs(dDy)) > 0.22;
        if (seamCue) ch = (lum > 0.24) ? ':' : '.';
        else ch = (lum < 0.16) ? ' ' : (lum < 0.30 ? '·' : (lum < 0.46 ? '.' : ':'));
      } else {
        ch = sampleStoneStippleGlyph(lum, dDx * 0.5, dDy * 0.5, x, y);
      }
      if (ch === ' ' && dC <= 0.001) continue;

      if (ctx) {
        const px = x * cellW;
        const pyTop = y * cellH;
        // Neutral obsidian cell backing (zero background hue tinting) — color & lighting live purely in glyphs
        ctx.fillStyle = `rgba(4,6,11,${underAlpha})`;
        ctx.fillRect(px, pyTop, cellW + 0.25, cellH + 0.25);
        if (ch !== ' ') {
          const boost = isFloorTile ? 1.06 : 1.18;
          const gr = Math.min(255, Math.round(r * boost + (isFloorTile ? 4 : 8)));
          const gg = Math.min(255, Math.round(g * boost + (isFloorTile ? 4 : 8)));
          const gb = Math.min(255, Math.round(b * boost + (isFloorTile ? 4 : 8)));
          ctx.fillStyle = `rgb(${gr},${gg},${gb})`;
          ctx.fillText(ch, px + cellW * 0.5, py);
        }
      }
      if (out) {
        out[written++] = x;
        out[written++] = y;
        out[written++] = ch;
        out[written++] = r;
        out[written++] = g;
        out[written++] = b;
      } else {
        written++;
      }
    }
  }
  return written;
}

export const BIOME_FOG_RGB = Object.freeze({
  obsidian_courtyard: [16, 23, 40],
  rime_watch_shelf: [18, 30, 50],
  mirror_hearth_hall: [32, 22, 32],
  amber_catacombs: [34, 24, 14],
  chevron_granary_nave: [38, 28, 18],
  honeybear_pantry_crypt: [36, 26, 16],
  sunken_foundry: [16, 26, 32],
  voltaic_brass_pit: [24, 28, 42],
  ledger_archive_hall: [20, 24, 38],
  briar_abyss: [14, 28, 24],
  sunken_timber_quay: [14, 26, 34],
  tristram_stone_barrow: [22, 28, 26],
  astral_sanctum: [20, 18, 40],
  celestial_loom_deck: [28, 20, 44],
  clockwork_oracle_spire: [22, 22, 42],
});

const _depthFogScratch = { r: 0, g: 0, b: 0, fogFactor: 0 };

/**
 * Shared zero-allocation 3-Plane Depth & Exponential Atmospheric Fog shader.
 * - plane 0 (Foreground): high contrast, deep obsidian shadow crush, crisp specular rim push.
 * - plane 1 (Midground): full playable warm/cool dynamic light clarity.
 * - plane 2 (Background): exponential atmospheric perspective fading into midnight/biome haze.
 */
export function applyDepthPlaneAndFog(r, g, b, depthPlane = 1, distZ = 0, biomeFogRgb = null, fogDensity = 0.085, out = _depthFogScratch) {
  const fRgb = biomeFogRgb || BIOME_FOG_RGB.obsidian_courtyard;
  let rr = r;
  let gg = g;
  let bb = b;
  let fogFactor = 0;

  if (depthPlane === 0) {
    // High-contrast near foreground framing (deep obsidian shadows + crisp bright rims)
    const lum = (0.2126 * rr + 0.7152 * gg + 0.0722 * bb) / 255;
    const contrast = lum < 0.25 ? 0.72 : (lum > 0.62 ? 1.18 : 1.04);
    rr = Math.min(255, rr * contrast);
    gg = Math.min(255, gg * contrast);
    bb = Math.min(255, bb * contrast);
  } else if (depthPlane === 2) {
    fogFactor = 1 - Math.exp(-Math.max(0, distZ) * fogDensity);
    if (fogFactor > 0.92) fogFactor = 0.92;
    rr = rr + (fRgb[0] - rr) * fogFactor;
    gg = gg + (fRgb[1] - gg) * fogFactor;
    bb = bb + (fRgb[2] - bb) * fogFactor;
  } else if (distZ > 1.5) {
    // Gentle distant midground haze
    fogFactor = Math.min(0.28, (1 - Math.exp(-(distZ - 1.5) * fogDensity * 0.35)));
    rr = rr + (fRgb[0] - rr) * fogFactor;
    gg = gg + (fRgb[1] - gg) * fogFactor;
    bb = bb + (fRgb[2] - bb) * fogFactor;
  }

  out.r = rr < 0 ? 0 : (rr > 255 ? 255 : Math.round(rr));
  out.g = gg < 0 ? 0 : (gg > 255 ? 255 : Math.round(gg));
  out.b = bb < 0 ? 0 : (bb > 255 ? 255 : Math.round(bb));
  out.fogFactor = fogFactor;
  return out;
}

const _microDetailScratch = { heightDelta: 0, glyphOverride: '', tintR: 1, tintG: 1, tintB: 1, matId: 1 };

/**
 * Shared zero-allocation Multi-Scale Procedural Micro-Detail Sampler.
 * Breaks up uniform brick/slab repetition across floors, walls, cliffs, pillars & ruins.
 */
export function sampleArchitecturalMicroDetail(wx, wy, wz, materialId = 1, biomeId = 'obsidian_courtyard', timeSec = 0, out = _microDetailScratch) {
  const ix = Math.floor(wx * 4.0);
  const iy = Math.floor(wy * 4.0);
  const iz = Math.floor(wz * 4.0);
  const hFine = hashCell01(ix, iy + iz * 17, 131);
  const hCoarse = hashCell01(ix >> 2, (iy >> 2) + (iz >> 2) * 13, 47);

  let hd = (hFine - 0.5) * 0.14 + (hCoarse - 0.5) * 0.18;
  let glyph = '';
  let tr = 1.0, tg = 1.0, tb = 1.0;
  let mat = materialId;

  if (materialId === ASCII_MAT_IDS.LIQUID) {
    const wave = Math.sin(wx * 2.2 + timeSec * 1.9 + Math.cos(wz * 1.7 - timeSec * 1.3));
    glyph = wave > 0.58 ? '≈' : (wave > 0.1 ? '~' : '·');
    tr = 0.85 + wave * 0.20;
    tg = 0.92 + wave * 0.22;
    tb = 1.06;
  } else if (materialId === ASCII_MAT_IDS.FOLIAGE) {
    const sway = Math.sin(wx * 1.1 + wy * 0.8 + timeSec * 2.1);
    glyph = sway > 0.35 ? '/' : (sway < -0.35 ? '\\' : (hFine > 0.5 ? 'v' : ','));
    tr = 0.72; tg = 1.12; tb = 0.82;
  } else if (hCoarse > 0.84 && hFine > 0.55 && (biomeId === 'obsidian_courtyard' || biomeId === 'briar_abyss')) {
    // Creeping weathered moss/lichen tuft breaking up flat stonework
    mat = ASCII_MAT_IDS.FOLIAGE;
    glyph = hFine > 0.78 ? 'w' : ';';
    tr = 0.62; tg = 0.96; tb = 0.74;
    hd -= 0.04;
  } else if (hCoarse < 0.16 && hFine > 0.68) {
    // Chipped/cracked masonry fissure
    hd -= 0.24;
    glyph = hFine > 0.84 ? '/' : ':';
    tr = 0.68; tg = 0.68; tb = 0.74;
  } else if (hCoarse > 0.72 && hFine > 0.88) {
    // Subtle carved relief / worn specular stone chip
    hd += 0.14;
    glyph = '+';
    tr = 1.12; tg = 1.10; tb = 1.16;
  }

  out.heightDelta = hd;
  out.glyphOverride = glyph;
  out.tintR = tr;
  out.tintG = tg;
  out.tintB = tb;
  out.matId = mat;
  return out;
}

export const BIOME_WEATHER_PROFILES = Object.freeze({
  obsidian_courtyard: Object.freeze({ kind: 'rain_ash', colorHex: '#93c5fd', splashHex: '#bae6fd', altHex: '#fdba74', count: 28 }),
  amber_catacombs: Object.freeze({ kind: 'embers', colorHex: '#fb923c', splashHex: '#fde047', altHex: '#f97316', count: 24 }),
  sunken_foundry: Object.freeze({ kind: 'embers', colorHex: '#f97316', splashHex: '#fef08a', altHex: '#ef4444', count: 30 }),
  briar_abyss: Object.freeze({ kind: 'rain_spores', colorHex: '#6ee7b7', splashHex: '#a7f3d0', altHex: '#34d399', count: 28 }),
  astral_sanctum: Object.freeze({ kind: 'frost_motes', colorHex: '#a5f3fc', splashHex: '#e0f2fe', altHex: '#818cf8', count: 26 }),
});

const _weatherScratch = { x: 0, y: 0, glyph: '|', colorHex: '#93c5fd', alpha: 0.4, isSplash: false };

/**
 * Zero-allocation deterministic weather & micro-particle sampler (Ansenjeo / ASCIILands).
 * Emits falling rain streaks (| /) with surface splash glints (· o *), rising ash/embers (^ ' ·),
 * drifting spores, or frost motes across the visible viewport.
 */
export function sampleWeatherParticleCell(idx, tick, viewW, viewH, biomeId = 'obsidian_courtyard', out = _weatherScratch) {
  const prof = BIOME_WEATHER_PROFILES[biomeId] || BIOME_WEATHER_PROFILES.obsidian_courtyard;
  const h1 = hashCell01(idx, 13, 71);
  const h2 = hashCell01(idx, 29, 107);
  const h3 = hashCell01(idx, 53, 193);
  const t = (tick || 0) * 0.016;
  const isRising = prof.kind === 'embers';

  if (isRising) {
    const speed = 26 + h2 * 34;
    const rawY = ((h1 * viewH) - t * speed) % Math.max(1, viewH);
    const py = rawY < 0 ? rawY + viewH : rawY;
    const px = ((h3 * viewW) + Math.sin(t * 1.8 + idx * 1.7) * 28) % Math.max(1, viewW);
    out.x = px < 0 ? px + viewW : px;
    out.y = py;
    out.isSplash = false;
    out.glyph = h2 > 0.65 ? '^' : (h2 > 0.30 ? "'" : '·');
    out.colorHex = h1 > 0.45 ? prof.colorHex : prof.splashHex;
    out.alpha = 0.24 + Math.abs(Math.sin(t * 2.4 + idx)) * 0.42;
    return out;
  }

  // Falling rain / spore / frost streak with periodic splash glint phase
  const speed = prof.kind === 'frost_motes' ? (16 + h2 * 20) : (108 + h2 * 64);
  const cycle = ((t * (speed / Math.max(120, viewH)) + h1) % 1);
  const baseX = (h3 * viewW + (prof.kind === 'rain_ash' ? -cycle * 44 : Math.sin(t * 1.1 + idx) * 22));
  const px = ((baseX % viewW) + viewW) % viewW;
  const py = cycle * viewH;

  if (cycle > 0.90 && prof.kind !== 'frost_motes') {
    const sp = (cycle - 0.90) / 0.10;
    out.x = px;
    out.y = (0.18 + h2 * 0.72) * viewH;
    out.isSplash = true;
    out.glyph = sp < 0.35 ? '·' : (sp < 0.72 ? 'o' : '*');
    out.colorHex = prof.splashHex;
    out.alpha = (1 - sp) * 0.56;
    return out;
  }

  out.x = px;
  out.y = py;
  out.isSplash = false;
  if (prof.kind === 'rain_ash') {
    out.glyph = (idx % 5 === 0) ? "'" : (h2 > 0.52 ? '|' : '/');
    out.colorHex = (idx % 5 === 0) ? prof.altHex : prof.colorHex;
    out.alpha = (idx % 5 === 0) ? 0.36 : (0.18 + h1 * 0.22);
  } else if (prof.kind === 'rain_spores') {
    out.glyph = h2 > 0.58 ? '|' : (h1 > 0.5 ? '·' : ';');
    out.colorHex = h2 > 0.58 ? prof.colorHex : prof.altHex;
    out.alpha = 0.22 + h1 * 0.26;
  } else {
    out.glyph = h2 > 0.66 ? '*' : '·';
    out.colorHex = h1 > 0.5 ? prof.colorHex : prof.altHex;
    out.alpha = 0.26 + Math.abs(Math.sin(t * 2.1 + idx)) * 0.34;
  }
  return out;
}

const _grassWaveScratch = { glyph: ';', swayX: 0, alpha: 0.45, gust: 0 };

/**
 * Zero-allocation traveling 2D wind-wave grass/moss/reed glyph sampler (Ansenjeo / Unlit Night).
 */
export function sampleWindWaveGrassGlyph(wx, wy, tick, density01 = 0.6, out = _grassWaveScratch) {
  const w = sampleWindField2D(wx * 0.045, wy * 0.045, tick, _windScratch);
  const vx = Number.isFinite(w.vx) ? w.vx : 0;
  const g = Number.isFinite(w.gust) ? w.gust : 0;
  out.gust = g;
  out.swayX = vx * 3.2;
  if (g > 0.52) out.glyph = vx >= 0 ? '/' : '\\';
  else if (g > 0.16) out.glyph = density01 > 0.62 ? 'v' : 'w';
  else if (g < -0.35) out.glyph = density01 > 0.55 ? ',' : "'";
  else out.glyph = density01 > 0.5 ? ';' : '|';
  out.alpha = Math.max(0.20, Math.min(0.72, 0.26 + density01 * 0.34 + Math.max(0, g) * 0.16));
  return out;
}

/**
 * Engine-wide 2D ASCII Material Breathing Profiles mirroring 3D MATERIAL_BREATHING_PROFILES.
 * Zero heap allocations in hot loops: every sprite material class breathes with physical honesty.
 */
export const ASCII_MATERIAL_BREATH_PROFILES = Object.freeze({
  // Legacy 9 material classes preserved verbatim for backwards compatibility
  cloth:     Object.freeze({ freqHz: 0.34, swayAmp: 1.65, liftAmp: 0.35, lumAmp: 0.04, stretchAllowed: false }),
  silk:      Object.freeze({ freqHz: 0.48, swayAmp: 2.35, liftAmp: 0.55, lumAmp: 0.06, stretchAllowed: false }),
  leather:   Object.freeze({ freqHz: 0.28, swayAmp: 0.72, liftAmp: 0.22, lumAmp: 0.02, stretchAllowed: false }),
  metal:     Object.freeze({ freqHz: 0.30, swayAmp: 0.00, liftAmp: 0.42, lumAmp: 0.08, stretchAllowed: false }),
  hair:      Object.freeze({ freqHz: 0.42, swayAmp: 1.85, liftAmp: 0.25, lumAmp: 0.03, stretchAllowed: false }),
  feather:   Object.freeze({ freqHz: 0.36, swayAmp: 1.45, liftAmp: 0.68, lumAmp: 0.05, stretchAllowed: false }),
  fur:       Object.freeze({ freqHz: 0.32, swayAmp: 1.15, liftAmp: 0.32, lumAmp: 0.03, stretchAllowed: false }),
  crystal:   Object.freeze({ freqHz: 0.58, swayAmp: 0.00, liftAmp: 0.18, lumAmp: 0.18, stretchAllowed: false }),
  organic:   Object.freeze({ freqHz: 0.30, swayAmp: 0.20, liftAmp: 0.55, lumAmp: 0.02, stretchAllowed: true }),
  // Wave 3 Full 23-Material Library breathing profiles
  stone:     Object.freeze({ freqHz: 0.14, swayAmp: 0.00, liftAmp: 0.04, lumAmp: 0.010, stretchAllowed: false }),
  marble:    Object.freeze({ freqHz: 0.16, swayAmp: 0.00, liftAmp: 0.03, lumAmp: 0.030, stretchAllowed: false }),
  granite:   Object.freeze({ freqHz: 0.12, swayAmp: 0.00, liftAmp: 0.02, lumAmp: 0.020, stretchAllowed: false }),
  limestone: Object.freeze({ freqHz: 0.14, swayAmp: 0.00, liftAmp: 0.03, lumAmp: 0.015, stretchAllowed: false }),
  wood:      Object.freeze({ freqHz: 0.22, swayAmp: 0.24, liftAmp: 0.12, lumAmp: 0.015, stretchAllowed: false }),
  bronze:    Object.freeze({ freqHz: 0.28, swayAmp: 0.00, liftAmp: 0.32, lumAmp: 0.070, stretchAllowed: false }),
  copper:    Object.freeze({ freqHz: 0.30, swayAmp: 0.00, liftAmp: 0.34, lumAmp: 0.080, stretchAllowed: false }),
  iron:      Object.freeze({ freqHz: 0.26, swayAmp: 0.00, liftAmp: 0.28, lumAmp: 0.050, stretchAllowed: false }),
  steel:     Object.freeze({ freqHz: 0.32, swayAmp: 0.00, liftAmp: 0.42, lumAmp: 0.100, stretchAllowed: false }),
  gold:      Object.freeze({ freqHz: 0.34, swayAmp: 0.00, liftAmp: 0.38, lumAmp: 0.120, stretchAllowed: false }),
  silver:    Object.freeze({ freqHz: 0.36, swayAmp: 0.00, liftAmp: 0.36, lumAmp: 0.110, stretchAllowed: false }),
  ceramic:   Object.freeze({ freqHz: 0.20, swayAmp: 0.00, liftAmp: 0.10, lumAmp: 0.040, stretchAllowed: false }),
  glass:     Object.freeze({ freqHz: 0.44, swayAmp: 0.00, liftAmp: 0.14, lumAmp: 0.120, stretchAllowed: false }),
  fabric:    Object.freeze({ freqHz: 0.38, swayAmp: 1.85, liftAmp: 0.42, lumAmp: 0.050, stretchAllowed: false }),
  feathers:  Object.freeze({ freqHz: 0.36, swayAmp: 1.45, liftAmp: 0.68, lumAmp: 0.050, stretchAllowed: false }),
  bone:      Object.freeze({ freqHz: 0.18, swayAmp: 0.06, liftAmp: 0.14, lumAmp: 0.020, stretchAllowed: false }),
  water:     Object.freeze({ freqHz: 0.62, swayAmp: 1.90, liftAmp: 0.24, lumAmp: 0.140, stretchAllowed: true }),
  fire:      Object.freeze({ freqHz: 1.35, swayAmp: 2.60, liftAmp: 1.85, lumAmp: 0.280, stretchAllowed: true }),
  ice:       Object.freeze({ freqHz: 0.46, swayAmp: 0.12, liftAmp: 0.20, lumAmp: 0.150, stretchAllowed: false }),
  arcane:    Object.freeze({ freqHz: 0.88, swayAmp: 1.75, liftAmp: 1.10, lumAmp: 0.240, stretchAllowed: true }),
});

const _matBreathScratch = { breathWave: 0, swayX: 0, liftY: 0, lumMul: 1, stretchAllowed: false };
export function computeMaterialBreathModulation(materialClass = 'cloth', timeSec = 0, phaseOffset = 0, out = _matBreathScratch) {
  const key = String(materialClass || 'cloth').toLowerCase();
  const prof = ASCII_MATERIAL_BREATH_PROFILES[key] || ASCII_MATERIAL_BREATH_PROFILES.cloth;
  const t = Number.isFinite(timeSec) ? timeSec : 0;
  const ph = Number.isFinite(phaseOffset) ? phaseOffset : 0;
  const w = Math.sin(t * Math.PI * 2 * prof.freqHz + ph);
  out.breathWave = w;
  out.swayX = w * prof.swayAmp;
  out.liftY = w * prof.liftAmp;
  out.lumMul = 1.0 + w * prof.lumAmp;
  out.stretchAllowed = prof.stretchAllowed;
  return out;
}

/**
 * Wave 3 Zero-Allocation 23-Material ASCII Shader Grammar Lookup.
 * Maps every one of the 23 canonical materials to its distinct glyph ramp, edge strokes,
 * roughness, specular boost, and colour palette without allocating per frame.
 */
export const MATERIAL_23_SHADER_PROFILES = Object.freeze({
  stone:     Object.freeze({ ramp: ' ·.,:;+=#%▓', edges: '│╱╲─', baseHex: '#596578', hiHex: '#94a3b8', shadowHex: '#1e2636', patinaHex: '#3f5d4e', roughness: 0.84, specMul: 0.12, wave1Id: 0 }),
  marble:    Object.freeze({ ramp: ' ·,;:~=+▒░█', edges: '│╱╲─', baseHex: '#d8d2c7', hiHex: '#f8fafc', shadowHex: '#6e6a66', patinaHex: '#9c9388', roughness: 0.30, specMul: 0.54, wave1Id: 0 }),
  granite:   Object.freeze({ ramp: ' .,:;%#▓▒░#', edges: '│╱╲─', baseHex: '#6c665f', hiHex: '#b4aca0', shadowHex: '#2a2724', patinaHex: '#8a7356', roughness: 0.74, specMul: 0.28, wave1Id: 0 }),
  limestone: Object.freeze({ ramp: ' ·.:-=+░▒▓',  edges: '│╱╲─', baseHex: '#b8a386', hiHex: '#eadac0', shadowHex: '#594836', patinaHex: '#8c7250', roughness: 0.88, specMul: 0.08, wave1Id: 0 }),
  wood:      Object.freeze({ ramp: '_-~^\'iI!lH▒', edges: '║┌┐═', baseHex: '#7c4d2e', hiHex: '#b88254', shadowHex: '#331d10', patinaHex: '#524034', roughness: 0.68, specMul: 0.22, wave1Id: 3 }),
  bronze:    Object.freeze({ ramp: '·-=7LTxFEM█', edges: '┃⟋⟍━', baseHex: '#a97942', hiHex: '#e6c286', shadowHex: '#3f2814', patinaHex: '#467d6e', roughness: 0.38, specMul: 0.74, wave1Id: 1 }),
  copper:    Object.freeze({ ramp: '·:-17xTFE#█', edges: '┃⟋⟍━', baseHex: '#c86d48', hiHex: '#f5b392', shadowHex: '#4d2215', patinaHex: '#3d9982', roughness: 0.42, specMul: 0.70, wave1Id: 1 }),
  iron:      Object.freeze({ ramp: '·-=1xTLFM█▓', edges: '┃⟋⟍━', baseHex: '#505b6d', hiHex: '#9aa8bd', shadowHex: '#181d26', patinaHex: '#7c4328', roughness: 0.60, specMul: 0.48, wave1Id: 1 }),
  steel:     Object.freeze({ ramp: '·-17XTLFE█*', edges: '┃⟋⟍━', baseHex: '#94a3b8', hiHex: '#f1f5f9', shadowHex: '#2b3648', patinaHex: '#64748b', roughness: 0.22, specMul: 0.92, wave1Id: 1 }),
  gold:      Object.freeze({ ramp: '·:+▪0TX◈$✦█', edges: '┃⟋⟍━', baseHex: '#d4a938', hiHex: '#fef08a', shadowHex: '#6b450d', patinaHex: '#b47b24', roughness: 0.20, specMul: 0.96, wave1Id: 2 }),
  silver:    Object.freeze({ ramp: '·:+0TX◈M✦♦█', edges: '┃⟋⟍━', baseHex: '#cbd5e1', hiHex: '#ffffff', shadowHex: '#475569', patinaHex: '#636c82', roughness: 0.18, specMul: 0.98, wave1Id: 2 }),
  ceramic:   Object.freeze({ ramp: '·:<>aAdK◇◈◊', edges: '╽◿◺╾', baseHex: '#28749c', hiHex: '#93dcf5', shadowHex: '#10344a', patinaHex: '#3c8f88', roughness: 0.24, specMul: 0.64, wave1Id: 12 }),
  glass:     Object.freeze({ ramp: ' ·`<>aAk◇◈♦', edges: '╽◿◺╾', baseHex: '#60a5fa', hiHex: '#e0f2fe', shadowHex: '#1e3a5f', patinaHex: '#a78bfa', roughness: 0.10, specMul: 0.88, wave1Id: 12 }),
  crystal:   Object.freeze({ ramp: '·<>aAdDk◇◈◊♦', edges: '╽◿◺╾', baseHex: '#8b5cf6', hiHex: '#f5d0fe', shadowHex: '#2e1065', patinaHex: '#38bdf8', roughness: 0.09, specMul: 0.95, wave1Id: 12 }),
  leather:   Object.freeze({ ramp: '.:_~()[]nm▒', edges: '┆⧸⧹┄', baseHex: '#6b4226', hiHex: '#a97149', shadowHex: '#29160b', patinaHex: '#4a2c18', roughness: 0.62, specMul: 0.26, wave1Id: 5 }),
  fabric:    Object.freeze({ ramp: '.,(){}csCSmW', edges: '┆⧸⧹┄', baseHex: '#9f1d35', hiHex: '#fb7185', shadowHex: '#3d0914', patinaHex: '#c9a227', roughness: 0.82, specMul: 0.16, wave1Id: 4 }),
  fur:       Object.freeze({ ramp: '`\'\"^vrnuwVmW', edges: '┊╰╯┈', baseHex: '#785032', hiHex: '#d6b48c', shadowHex: '#28180e', patinaHex: '#94a3b8', roughness: 0.84, specMul: 0.20, wave1Id: 6 }),
  feathers:  Object.freeze({ ramp: '`\'~^vyfYVw✦', edges: '┊╰╯┈', baseHex: '#e2e8f0', hiHex: '#fffbeb', shadowHex: '#475569', patinaHex: '#38bdf8', roughness: 0.50, specMul: 0.44, wave1Id: 7 }),
  bone:      Object.freeze({ ramp: '.:iIlcCL0O█', edges: '│╱╲─', baseHex: '#dfd5c0', hiHex: '#fbf8f1', shadowHex: '#5c5243', patinaHex: '#998768', roughness: 0.54, specMul: 0.34, wave1Id: 8 }),
  water:     Object.freeze({ ramp: '_~∼∿≈°◌o○O◎◐', edges: '╎╭╮╌', baseHex: '#1e5f8a', hiHex: '#bae6fd', shadowHex: '#0a1f33', patinaHex: '#2dd4bf', roughness: 0.06, specMul: 0.90, wave1Id: 11 }),
  fire:      Object.freeze({ ramp: '`^~jfzJZ*&✦✹', edges: '╿◸◹╼', baseHex: '#f97316', hiHex: '#fffbeb', shadowHex: '#991b1b', patinaHex: '#fde047', roughness: 0.04, specMul: 1.00, wave1Id: 9 }),
  ice:       Object.freeze({ ramp: '·`<>°kK◇◈◊♦✦', edges: '╽◿◺╾', baseHex: '#38bdf8', hiHex: '#f0f9ff', shadowHex: '#0c4a6e', patinaHex: '#a5f3fc', roughness: 0.18, specMul: 0.84, wave1Id: 10 }),
  arcane:    Object.freeze({ ramp: '·?°◌jzZ&@◉●✦✹', edges: '╿◸◹╼', baseHex: '#a855f7', hiHex: '#f3e8ff', shadowHex: '#3b0764', patinaHex: '#38bdf8', roughness: 0.05, specMul: 0.98, wave1Id: 14 }),
});

export function resolveMaterial23ShaderProfile(materialId = 'stone') {
  const key = String(materialId || 'stone').trim().toLowerCase();
  return MATERIAL_23_SHADER_PROFILES[key] || MATERIAL_23_SHADER_PROFILES.stone;
}

const _mat23CellScratch = { glyph: '·', colorHex: '#94a3b8', wave1Id: 0, isEdge: false, isPatina: false };
export function sampleMaterial23AsciiCell(materialId = 'stone', lum01 = 0.5, gradX = 0, gradY = 0, col = 0, row = 0, tick = 0, out = _mat23CellScratch) {
  const key = String(materialId || 'stone').trim().toLowerCase();
  const prof = MATERIAL_23_SHADER_PROFILES[key] || MATERIAL_23_SHADER_PROFILES.stone;
  const gx = Math.abs(gradX);
  const gy = Math.abs(gradY);
  const gradMag = gx + gy;
  const noise = hashCell01(col, row, prof.wave1Id * 31 + 7);
  const breath = computeMaterialBreathModulation(key, (tick || 0) / 60, (col * 0.21 + row * 0.17), _matBreathScratch);
  const modLum = Math.max(0, Math.min(1, lum01 * breath.lumMul + (noise - 0.5) * 0.12));

  let glyph = '·';
  let isEdge = false;
  if (gradMag > 0.36) {
    isEdge = true;
    const eIdx = gx > gy * 1.4 ? 0 : (gy > gx * 1.4 ? 3 : (gradX * gradY >= 0 ? 2 : 1));
    glyph = prof.edges[eIdx] || '|';
  } else {
    const ramp = prof.ramp;
    const idx = Math.min(ramp.length - 1, Math.max(0, Math.floor(modLum * (ramp.length - 0.001))));
    glyph = ramp[idx];
  }

  const isPatina = (key === 'copper' || key === 'bronze' || key === 'stone' || key === 'ceramic' || key === 'marble')
    && noise > 0.78 && modLum < 0.62;
  let colorHex = prof.baseHex;
  if (isPatina) colorHex = prof.patinaHex;
  else if (modLum > 0.72 - prof.specMul * 0.12) colorHex = prof.hiHex;
  else if (modLum < 0.28) colorHex = prof.shadowHex;

  out.glyph = glyph;
  out.colorHex = colorHex;
  out.wave1Id = prof.wave1Id;
  out.isEdge = isEdge;
  out.isPatina = isPatina;
  return out;
}


