/**
 * KIZUNA SHARED MODULAR 2D FX & ASCII STYLE ENGINE (PIPELINE v4.3)
 *
 * Pure ES module (zero Node/DOM dependencies) shared identically by:
 *   1. KIZUNA Character Forge (/forge) — live 2D Canvas ASCII preview
 *   2. KIZUNA Combat Sandbox (/kizuna) — live playable custom boss/mob arena
 *   3. Modular Part Kit & Pipeline v4 Auditor
 *
 * Implements:
 *   - 9 Curated Elemental Energy Palettes (ENERGY_TYPES)
 *   - Slot #14: Orbiting Companions (including Lina Twin Flying Flame Dragons!)
 *   - Slot #15: Socket-to-Socket Energy Tethering (route + energy type + style)
 *   - Slot #16: Body Surface Overlay Effects Over Sprite (front / wrap / rim)
 *   - Fast 2D ASCII Post-Style Processing (glyph ramp, contrast, brightness, saturation, outline ink)
 */

export const ENERGY_TYPES = {
  solar_flame: {
    id: 'solar_flame',
    label: 'Solar Flame',
    source: 'LINA',
    core: '#fffcd0',
    mid: '#ffd446',
    outer: '#ff7620',
    deep: '#e42a16',
    glowHex: '#ff7420'
  },
  cryo_frost: {
    id: 'cryo_frost',
    label: 'Cryo Frost',
    source: 'FROST',
    core: '#eefcff',
    mid: '#84d8ff',
    outer: '#38bdf8',
    deep: '#1b47b8',
    glowHex: '#56c2ff'
  },
  astral_lunar: {
    id: 'astral_lunar',
    label: 'Astral Lunar',
    source: 'MOON',
    core: '#f8fafc',
    mid: '#7dd3fc',
    outer: '#6366f1',
    deep: '#1e1b4b',
    glowHex: '#67e8f9'
  },
  phantom_lightning: {
    id: 'phantom_lightning',
    label: 'Phantom Lightning',
    source: 'ISOKA',
    core: '#fff1f2',
    mid: '#fda4af',
    outer: '#f43f5e',
    deep: '#881337',
    glowHex: '#fb7185'
  },
  harmonic_gold: {
    id: 'harmonic_gold',
    label: 'Harmonic Gold',
    source: 'COND',
    core: '#fefce8',
    mid: '#fde047',
    outer: '#c084fc',
    deep: '#5b21b6',
    glowHex: '#facc15'
  },
  venom_amber: {
    id: 'venom_amber',
    label: 'Venom Amber',
    source: 'VESPA',
    core: '#fef9c3',
    mid: '#facc15',
    outer: '#d97706',
    deep: '#78350f',
    glowHex: '#f59e0b'
  },
  abyssal_sea: {
    id: 'abyssal_sea',
    label: 'Abyssal Sea',
    source: 'BRINE',
    core: '#ecfeff',
    mid: '#67e8f9',
    outer: '#0284c7',
    deep: '#0c4a6e',
    glowHex: '#22d3ee'
  },
  blood_crimson: {
    id: 'blood_crimson',
    label: 'Blood Crimson',
    source: 'MOON',
    core: '#ffe4e6',
    mid: '#fb7185',
    outer: '#dc2626',
    deep: '#7f1d1d',
    glowHex: '#ef4444'
  },
  void_violet: {
    id: 'void_violet',
    label: 'Void Violet',
    source: 'CORE',
    core: '#f5f3ff',
    mid: '#d8b4fe',
    outer: '#9333ea',
    deep: '#3b0764',
    glowHex: '#a855f7'
  }
};

export const COMPANION_CATALOG = [
  { id: 'none',                    label: 'None',                    source: 'CORE',  tag: 'Clean solo silhouette with zero orbiting entities' },
  { id: 'lina_twin_dragons',       label: 'Twin Flying Dragons',     source: 'LINA',  tag: '2 serpentine depth-sorted flame dragons coiling body' },
  { id: 'frost_cryo_shards',       label: 'Orbiting Cryo Shards',    source: 'FROST', tag: 'Faceted crystalline ice lances & cold vapor halo' },
  { id: 'moonhowl_astral_wisps',   label: 'Astral Wisps & Chakrams', source: 'MOON',  tag: 'Twin spinning crescent blades + lunar spirit wisps' },
  { id: 'isoka_lightning_arcs',    label: 'Phantom Lightning Arcs',  source: 'ISOKA', tag: 'Clutter-capped reactive card-spark bolts' },
  { id: 'ronin_sakura_echoes',     label: 'Sakura & Ki Echoes',      source: 'RONIN', tag: 'Drifting wind blossoms & crescent blade echoes' },
  { id: 'brine_abyssal_spray',     label: 'Abyssal Sea-Spray',       source: 'BRINE', tag: 'Swirling ocean foam ribbons & spectral tentacles' },
  { id: 'conductor_musical_staff', label: 'Golden Staff & Clefs',    source: 'COND',  tag: 'Orbiting 5-line musical ribbon & floating treble clefs' },
  { id: 'vespa_wasp_swarm',        label: 'Royal Wasp Swarm',        source: 'VESPA', tag: 'Buzzing hornet drone escort circling wings' },
  { id: 'shadow_wraith_orbs',      label: 'Shadow Wraith Orbs',      source: 'CORE',  tag: '3 hovering spectral spirit lanterns with trailing wisps' }
];

export const ENERGY_TETHER_ROUTES = [
  { id: 'none',              label: 'None',                     sockets: [], tag: 'No socket-to-socket energy bridge' },
  { id: 'chest_to_weapon_r', label: 'Chest Core -> Weapon R',   sockets: [['CHEST_CORE', 'WEAPON_TIP_R']], tag: 'Classic Frost/Lina primary weapon conduit' },
  { id: 'chest_to_hand_l',   label: 'Chest Core -> Off-Hand L', sockets: [['CHEST_CORE', 'HAND_CAST_L']], tag: 'Core-to-orb or casting palm energy feed' },
  { id: 'weapon_to_hand',    label: 'Weapon R <-> Off-Hand L',  sockets: [['WEAPON_TIP_R', 'HAND_CAST_L']], tag: 'Two-hand tension arc (Isoka / dual casters)' },
  { id: 'wings_to_weapon',   label: 'Wings -> Weapon & Hand',   sockets: [['BACK_WING_R', 'WEAPON_TIP_R'], ['BACK_WING_L', 'HAND_CAST_L']], tag: 'Dual wing-to-arm power siphon' },
  { id: 'crown_conduit',     label: 'Crown -> Chest -> Weapon', sockets: [['CROWN_APEX', 'CHEST_CORE'], ['CHEST_CORE', 'WEAPON_TIP_R']], tag: 'Sovereign crown-channel conduit' },
  { id: 'full_network',      label: 'Full Sovereign Network',   sockets: [['CROWN_APEX', 'CHEST_CORE'], ['CHEST_CORE', 'WEAPON_TIP_R'], ['CHEST_CORE', 'HAND_CAST_L']], tag: '3-branch core energy web (clutter-capped)' },
  { id: 'twin_orbit_link',   label: 'Wing-to-Wing Halo Tether', sockets: [['BACK_WING_L', 'BACK_WING_R'], ['CHEST_CORE', 'CROWN_APEX']], tag: 'Overhead halo & duo-tether chain' }
];

export const ENERGY_TETHER_STYLES = [
  { id: 'arcing_stream',  label: 'Arcing Stream' },
  { id: 'crackling_bolt', label: 'Crackling Bolt' },
  { id: 'taut_filament',  label: 'Taut Filament' },
  { id: 'spiral_conduit', label: 'Spiral Conduit' }
];

export const BODY_OVERLAY_CATALOG = [
  { id: 'none',             label: 'None',                    source: 'CORE',  tag: 'Pure crisp ASCII body with zero surface FX' },
  { id: 'flame_ribbons',    label: 'Flame Ribbons & Shimmer', source: 'LINA',  tag: 'Rising fiery ribbons wrapping shoulders & waist' },
  { id: 'rime_frost',       label: 'Rime Frost Crust & Mist', source: 'FROST', tag: 'Crystalline frost facets & drifting cold vapor' },
  { id: 'lightning_sheath', label: 'Lightning Body Sheath',   source: 'ISOKA', tag: 'Clutter-safe reactive static arcs over armor' },
  { id: 'astral_starlight', label: 'Astral Starlight Shroud', source: 'MOON',  tag: 'Twinkling lunar constellations & eclipse mist' },
  { id: 'ember_sparks',     label: 'Rising Ember Sparks',     source: 'LINA',  tag: 'Upward thermal cinders drifting off torso' },
  { id: 'golden_notes',     label: 'Golden Resonance Notes',  source: 'COND',  tag: 'Harmonic shimmer & musical sparks over cloak' },
  { id: 'abyssal_spray',    label: 'Dripping Abyssal Spray',  source: 'BRINE', tag: 'Cold sea-foam droplets & brine mist' },
  { id: 'venom_haze',       label: 'Venom Pollen Haze',       source: 'VESPA', tag: 'Gilded spore specks & translucent amber sheen' },
  { id: 'bloodlust_aura',   label: 'Bloodlust Afterimage',    source: 'MOON',  tag: 'Crimson edge rim-flares & predatory heat waves' }
];

export const BODY_OVERLAY_PASSES = [
  { id: 'wrap',  label: 'Wrap Rear + Front' },
  { id: 'front', label: 'Over Body (Front)' },
  { id: 'rim',   label: 'Rim Edge Only' }
];

export const ASCII_RAMP_PRESETS = {
  kizuna_classic: { id: 'kizuna_classic', label: 'KIZUNA Classic',  chars: ' .,:;+=*#%@' },
  crisp_blocks:   { id: 'crisp_blocks',   label: 'Crisp Blocks',    chars: ' ·░▒▓█' },
  fine_etch:      { id: 'fine_etch',      label: 'Fine Etching',    chars: ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$' },
  heavy_ink:      { id: 'heavy_ink',      label: 'Heavy Ink Bold',  chars: ' .:-=+*#%@█' }
};

export const DEFAULT_ENERGY_TETHER = {
  route: 'none',
  energyType: 'solar_flame',
  style: 'arcing_stream',
  intensity: 0.75
};

export const DEFAULT_BODY_OVERLAY = {
  type: 'none',
  energyType: 'match_glow',
  layerPass: 'wrap',
  intensity: 0.65
};

export const DEFAULT_ASCII_STYLE = {
  ramp: 'kizuna_classic',
  contrast: 1.0,
  brightness: 1.0,
  saturation: 1.0,
  outlineInk: 0.0
};

function clamp(v, lo, hi) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo;
}

function hexToRgbLocal(hex) {
  const h = String(hex || '#38bdf8').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0
  ];
}

function rgbToHexLocal(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function resolveEnergyPalette(energyTypeId, fallbackGlowHex = '#38bdf8') {
  if (energyTypeId && energyTypeId !== 'match_glow' && ENERGY_TYPES[energyTypeId]) {
    return ENERGY_TYPES[energyTypeId];
  }
  const [r, g, b] = hexToRgbLocal(fallbackGlowHex);
  return {
    id: 'custom_glow',
    label: 'Match Palette Glow',
    core: rgbToHexLocal(r + (255 - r) * 0.78, g + (255 - g) * 0.78, b + (255 - b) * 0.78),
    mid: rgbToHexLocal(r + (255 - r) * 0.35, g + (255 - g) * 0.35, b + (255 - b) * 0.35),
    outer: fallbackGlowHex,
    deep: rgbToHexLocal(r * 0.48, g * 0.48, b * 0.48),
    glowHex: fallbackGlowHex
  };
}

/**
 * Fast, non-destructive 2D ASCII style processor (runs in <2ms on a 128x74 packed frame).
 * Supports Glyph Ramp swapping, Contrast, Brightness, Saturation, and Dark Outline Ink!
 */
export function applyAsciiStyleToPacked(packed, styleSpec) {
  if (!packed || !Array.isArray(packed.runs)) return packed;
  const st = styleSpec || DEFAULT_ASCII_STYLE;
  const rampKey = ASCII_RAMP_PRESETS[st.ramp] ? st.ramp : 'kizuna_classic';
  const contrast = clamp(st.contrast ?? 1.0, 0.65, 1.55);
  const brightness = clamp(st.brightness ?? 1.0, 0.70, 1.40);
  const saturation = clamp(st.saturation ?? 1.0, 0.40, 1.60);
  const outlineInk = clamp(st.outlineInk ?? 0.0, 0.0, 1.0);

  if (rampKey === 'kizuna_classic' && Math.abs(contrast - 1) < 0.01 && Math.abs(brightness - 1) < 0.01 && Math.abs(saturation - 1) < 0.01 && outlineInk < 0.02) {
    return packed;
  }

  const rampChars = ASCII_RAMP_PRESETS[rampKey].chars;
  const remapGlyph = rampKey !== 'kizuna_classic';
  const cols = packed.cols || 128;
  const rows = packed.rows || 74;

  // Build quick occupancy set only when dark outline ink is requested
  let occ = null;
  if (outlineInk >= 0.02) {
    occ = new Uint8Array(cols * rows);
    for (const run of packed.runs) {
      const r = run[0];
      const c0 = run[1];
      const txt = run[2];
      for (let i = 0; i < txt.length; i++) {
        if (txt[i] !== ' ') {
          const cc = c0 + i;
          if (r >= 0 && r < rows && cc >= 0 && cc < cols) occ[r * cols + cc] = 1;
        }
      }
    }
  }

  const adjustColor = (hex) => {
    let [r, g, b] = hexToRgbLocal(hex);
    // Brightness
    r *= brightness; g *= brightness; b *= brightness;
    // Contrast around mid-tone 110
    r = (r - 110) * contrast + 110;
    g = (g - 110) * contrast + 110;
    b = (b - 110) * contrast + 110;
    // Saturation (Rec.709 luminance)
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = lum + (r - lum) * saturation;
    g = lum + (g - lum) * saturation;
    b = lum + (b - lum) * saturation;
    return [
      Math.max(0, Math.min(255, Math.round(r))),
      Math.max(0, Math.min(255, Math.round(g))),
      Math.max(0, Math.min(255, Math.round(b)))
    ];
  };

  const outRuns = [];
  for (const run of packed.runs) {
    const row = run[0];
    const col0 = run[1];
    const text = run[2];
    const color = run[3];
    const [ar, ag, ab] = adjustColor(color);
    const lumNorm = (0.2126 * ar + 0.7152 * ag + 0.0722 * ab) / 255;

    let newText = text;
    if (remapGlyph) {
      const idx = Math.max(1, Math.min(rampChars.length - 1, Math.round(lumNorm * (rampChars.length - 1))));
      let s = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === ' ') s += ' ';
        else if (ch === '@' || ch === '✦' || ch === '♦' || ch === '*') s += ch;
        else {
          const jitter = ((row * 7 + col0 + i * 3) % 3) - 1;
          const ci = Math.max(1, Math.min(rampChars.length - 1, idx + jitter));
          s += rampChars[ci];
        }
      }
      newText = s;
    }

    if (!occ) {
      outRuns.push([row, col0, newText, rgbToHexLocal(ar, ag, ab)]);
    } else {
      // Split edge cells slightly darker for crisp comic-ink outline readability
      const baseHex = rgbToHexLocal(ar, ag, ab);
      const edgeScale = 1 - outlineInk * 0.58;
      const edgeHex = rgbToHexLocal(ar * edgeScale, ag * edgeScale, ab * edgeScale);
      let segStart = 0;
      let segEdge = false;
      for (let i = 0; i <= newText.length; i++) {
        const c = col0 + i;
        let isEdge = false;
        if (i < newText.length && newText[i] !== ' ') {
          const up = row > 0 ? occ[(row - 1) * cols + c] : 0;
          const dn = row + 1 < rows ? occ[(row + 1) * cols + c] : 0;
          const lf = c > 0 ? occ[row * cols + (c - 1)] : 0;
          const rt = c + 1 < cols ? occ[row * cols + (c + 1)] : 0;
          isEdge = !(up && dn && lf && rt);
        }
        if (i === 0) {
          segEdge = isEdge;
        } else if (i === newText.length || isEdge !== segEdge) {
          outRuns.push([row, col0 + segStart, newText.slice(segStart, i), segEdge ? edgeHex : baseHex]);
          segStart = i;
          segEdge = isEdge;
        }
      }
    }
  }

  return { ...packed, runs: outRuns };
}

/* ============================================================================
 * 2-PASS CANVAS2D FX RENDERER (COMPANIONS + ENERGY TETHER + BODY SURFACE FX)
 *
 * geom = {
 *   centerX, centerY, groundY, bodyH, bodyW, scaleMul,
 *   socketsPx: { CHEST_CORE: [x,y], WEAPON_TIP_R: [x,y], ... }
 * }
 * pass = 'REAR' | 'FRONT'
 * ============================================================================ */

function drawSerpentineFlameDragon2D(ctx, dIdx, geom, pass, tSec, pal, glowOn) {
  const { centerX, groundY, bodyH, scaleMul } = geom;
  const s = scaleMul || 1;
  const isRear = pass === 'REAR';
  // True Infinity Figure-8 (Lemniscate / Lissajous 1:2) around Lina's center with opposing twin phase!
  const headTheta = tSec * 1.15 + 0.72 + dIdx * Math.PI;
  const arcSpan = Math.PI * 0.96;
  const rxBase = Math.max(98 * s, bodyH * 0.80);
  const spanY = bodyH * 0.58;
  const midY = groundY - bodyH * 0.52;
  const segCount = 28;

  const [dr, dg, db] = hexToRgbLocal(pal.deep);
  const [or, og, ob] = hexToRgbLocal(pal.outer);
  const [mr, mg, mb] = hexToRgbLocal(pal.mid);
  const [cr, cg, cb] = hexToRgbLocal(pal.core);

  const pts = [];
  for (let i = 0; i <= segCount; i++) {
    const u = i / segCount; // 0 = flame tail -> 1 = dragon skull
    const theta = headTheta - (1 - u) * arcSpan;
    const depth = -Math.cos(theta);
    const slither = Math.sin(u * Math.PI * 4.0 - tSec * 6.2 + dIdx * 2.1) * 3.6 * s * Math.sin(u * Math.PI);
    pts.push({
      x: centerX + Math.sin(theta) * rxBase + slither * 0.24,
      y: midY + Math.sin(theta * 2.0) * (spanY * 0.52) + slither,
      depth,
      u
    });
  }

  const baseAlpha = isRear ? 0.76 : 0.64;
  const n = pts.length;
  const animTick = Math.floor(tSec * 4.5);
  const rimGlyphs = ['.', "'", '^', '~', '-'];
  const flankGlyphs = ['~', 's', 'S', '^', '~', 's'];
  const coreGlyphs = ['S', '^', '~', 's', '*'];

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Dark-grounded subtle under-trace + Wing-Matched Multi-Row ASCII Body & Pinions
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const midDepth = (a.depth + b.depth) * 0.5;
    if ((isRear && midDepth >= 0) || (!isRear && midDepth < 0)) continue;

    const u = (i + 0.5) / (n - 1);
    const thickness = Math.sin(Math.pow(u, 0.70) * Math.PI) * 0.80 + 0.24 * Math.pow(u, 1.32);
    const coreW = Math.max(1.2, 5.8 * thickness * s);
    const depthEdgeFade = Math.min(1, 0.66 + Math.abs(midDepth) * 0.68);
    const segAlpha = Math.min(0.80, baseAlpha * depthEdgeFade * (0.64 + u * 0.30));

    if (isRear) {
      ctx.strokeStyle = `rgba(${Math.round(dr * 0.3)}, ${Math.round(dg * 0.3)}, ${Math.round(db * 0.45)}, ${(segAlpha * 0.26).toFixed(3)})`;
      ctx.lineWidth = coreW * 1.15;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

      ctx.strokeStyle = `rgba(${dr}, ${dg}, ${db}, ${(segAlpha * 0.20).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.7, coreW * 0.32);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    } else {
      // Keep Lina's upper face clear while showing the crisp Figure-8 crossing across waist/hips!
      const segY = (a.y + b.y) * 0.5;
      const inFaceBox = (segY < groundY - bodyH * 0.60) && (Math.abs(((a.x + b.x) * 0.5) - centerX) < rxBase * 0.28);
      if (inFaceBox) continue;
      ctx.strokeStyle = `rgba(${mr}, ${mg}, ${mb}, ${(segAlpha * 0.22).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.5, 0.75 * s);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy) || 1;
    const segAng = Math.atan2(dy, dx);
    const nx = -dy / segLen;
    const ny = dx / segLen;
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;

    if (i >= 2 && i <= n - 3 && i % 2 === 0) {
      const plumeSide = (i % 4 === 0) ? -1 : 1;
      const flick = Math.sin(tSec * 6.0 + i * 0.9) * 0.14;
      const plumeAng = segAng + Math.PI + plumeSide * (0.62 + flick);
      const plumeLen = (10.5 + thickness * 9.5) * s;
      const pxCos = Math.cos(plumeAng);
      const pySin = Math.sin(plumeAng);
      const plumeChars = ['s', '~', '^', "'"];
      ctx.font = `700 ${Math.max(6, Math.round(7.4 * s))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let pk = 0; pk < 3; pk++) {
        const pFrac = 0.28 + pk * 0.34;
        const pch = plumeChars[(i + pk + animTick) % plumeChars.length];
        ctx.fillStyle = pk === 0
          ? `rgba(${or}, ${og}, ${ob}, ${(segAlpha * 0.78).toFixed(3)})`
          : (pk === 1
            ? `rgba(${dr}, ${dg}, ${db}, ${(segAlpha * 0.72).toFixed(3)})`
            : `rgba(${Math.round(dr * 0.85)}, ${Math.round(dg * 1.1)}, ${Math.round(db * 1.1)}, ${(segAlpha * 0.58).toFixed(3)})`);
        ctx.fillText(pch, mx + pxCos * plumeLen * pFrac, my + pySin * plumeLen * pFrac);
      }
    }

    const baseGlyphPx = Math.max(6, Math.round((6.8 + thickness * 2.2) * s));
    ctx.font = `700 ${baseGlyphPx}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const rimOff = (3.4 * thickness + 1.4) * s;
    const flankOff = (1.65 * thickness) * s;

    if (thickness > 0.36) {
      for (const side of [-1, 1]) {
        const rCh = rimGlyphs[(i + (side > 0 ? 1 : 3) + animTick) % rimGlyphs.length];
        ctx.save();
        ctx.translate(mx + nx * rimOff * side, my + ny * rimOff * side);
        ctx.rotate(segAng);
        ctx.fillStyle = `rgba(${dr}, ${dg}, ${db}, ${(segAlpha * 0.78).toFixed(3)})`;
        ctx.fillText(rCh, 0, 0);
        ctx.restore();
      }
    }

    for (const side of [-1, 1]) {
      const fCh = flankGlyphs[(i * 2 + (side > 0 ? 0 : 2) + animTick) % flankGlyphs.length];
      ctx.save();
      ctx.translate(mx + nx * flankOff * side, my + ny * flankOff * side);
      ctx.rotate(segAng);
      ctx.fillStyle = `rgba(${or}, ${og}, ${ob}, ${(segAlpha * 0.88).toFixed(3)})`;
      ctx.fillText(fCh, 0, 0);
      ctx.restore();
    }

    const cCh = coreGlyphs[(i + animTick) % coreGlyphs.length];
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(segAng);
    ctx.fillStyle = i % 5 === 0
      ? `rgba(${cr}, ${cg}, ${cb}, ${(segAlpha * 0.62).toFixed(3)})`
      : `rgba(${mr}, ${mg}, ${mb}, ${(segAlpha * 0.86).toFixed(3)})`;
    ctx.fillText(cCh, 0, 0);
    ctx.restore();
  }

  // 2. Sculpted Multi-Plume ASCII Tail Fan
  const tail = pts[0];
  const tailNext = pts[1];
  if ((isRear && tail.depth < 0) || (!isRear && tail.depth >= 0)) {
    const tAng = Math.atan2(tail.y - tailNext.y, tail.x - tailNext.x);
    const tAlpha = Math.min(0.88, baseAlpha * 0.94);
    const tailGlyphs = ['~', 's', '^', "'"];
    ctx.save();
    ctx.translate(tail.x, tail.y);
    ctx.rotate(tAng);
    ctx.font = `700 ${Math.max(6, Math.round(7.4 * s))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    [-0.50, -0.25, 0, 0.25, 0.50].forEach((spread, idx) => {
      const isCenter = idx === 2;
      const isInner = idx === 1 || idx === 3;
      const len = (isCenter ? 20 : (isInner ? 15 : 11)) * s;
      ctx.strokeStyle = `rgba(${dr}, ${dg}, ${db}, ${(tAlpha * 0.30).toFixed(3)})`;
      ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.52, Math.sin(spread) * len * 0.45, len, Math.sin(spread) * len * 0.72);
      ctx.stroke();

      for (let tk = 1; tk <= 3; tk++) {
        const tf = tk / 3.2;
        const px = len * tf;
        const py = Math.sin(spread) * len * (0.28 + tf * 0.44);
        ctx.fillStyle = tk === 1 && isCenter
          ? `rgba(${mr}, ${mg}, ${mb}, ${(tAlpha * 0.86).toFixed(3)})`
          : (tk <= 2
            ? `rgba(${or}, ${og}, ${ob}, ${(tAlpha * 0.82).toFixed(3)})`
            : `rgba(${dr}, ${dg}, ${db}, ${(tAlpha * 0.72).toFixed(3)})`);
        ctx.fillText(tailGlyphs[(idx + tk + animTick) % tailGlyphs.length], px, py);
      }
    });
    ctx.restore();
  }

  // 3. Sculpted ASCII Eastern Dragon Head
  const head = pts[n - 1];
  const neck = pts[n - 2];
  if ((isRear && head.depth < 0) || (!isRear && head.depth >= 0)) {
    const hAng = Math.atan2(head.y - neck.y, head.x - neck.x);
    const hAlpha = Math.min(0.92, baseAlpha * 1.05);
    const hs = 1.02 * s;

    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(hAng);

    ctx.fillStyle = `rgba(${Math.round(dr * 0.22)}, ${Math.round(dg * 0.24)}, ${Math.round(db * 0.28)}, ${(Math.min(0.78, hAlpha * 0.76)).toFixed(3)})`;
    ctx.strokeStyle = `rgba(${dr}, ${dg}, ${db}, ${(Math.min(0.86, hAlpha * 0.72)).toFixed(3)})`;
    ctx.lineWidth = 1.15 * hs;
    ctx.beginPath();
    ctx.moveTo(15.5 * hs, -1.7 * hs);
    ctx.lineTo(6.8 * hs, -5.8 * hs);
    ctx.lineTo(-4.2 * hs, -6.2 * hs);
    ctx.lineTo(-8.4 * hs, 0);
    ctx.lineTo(-4.2 * hs, 6.0 * hs);
    ctx.lineTo(13.0 * hs, 4.0 * hs);
    ctx.lineTo(5.6 * hs, 0.9 * hs);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = `700 ${Math.max(6, Math.round(7.4 * hs))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maneChars = ['~', '^', 's', "'"];
    for (const my of [-7.2, -3.2, 3.2, 7.2]) {
      for (let mk = 0; mk < 3; mk++) {
        const frac = mk / 2;
        const mxPos = (-3 - mk * 6.5) * hs;
        const myPos = (my * (0.65 + frac * 0.65)) * hs;
        ctx.fillStyle = mk === 0
          ? `rgba(${or}, ${og}, ${ob}, ${(hAlpha * 0.88).toFixed(3)})`
          : (mk === 1
            ? `rgba(${dr}, ${dg}, ${db}, ${(hAlpha * 0.78).toFixed(3)})`
            : `rgba(${Math.round(dr * 0.8)}, ${Math.round(dg * 0.85)}, ${Math.round(db * 0.85)}, ${(hAlpha * 0.62).toFixed(3)})`);
        ctx.fillText(maneChars[(mk + Math.abs(Math.round(my)) + animTick) % maneChars.length], mxPos, myPos);
      }
    }

    ctx.strokeStyle = `rgba(${mr}, ${mg}, ${mb}, ${(Math.min(0.86, hAlpha * 0.74)).toFixed(3)})`;
    ctx.lineWidth = 1.15 * hs;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-1 * hs, sgn * 4.4 * hs);
      ctx.quadraticCurveTo(-10.5 * hs, sgn * 11.2 * hs, -20.5 * hs, sgn * 9.8 * hs);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10.5 * hs, sgn * 9.2 * hs);
      ctx.lineTo(-15.5 * hs, sgn * 14.2 * hs);
      ctx.stroke();

      ctx.fillStyle = `rgba(${mr}, ${mg}, ${mb}, ${(hAlpha * 0.84).toFixed(3)})`;
      ctx.fillText(sgn < 0 ? '/' : '\\', -9.5 * hs, sgn * 9.6 * hs);
      ctx.fillStyle = `rgba(${or}, ${og}, ${ob}, ${(hAlpha * 0.80).toFixed(3)})`;
      ctx.fillText('Y', -16.5 * hs, sgn * 12.6 * hs);
      ctx.fillText('~', -20.5 * hs, sgn * 9.8 * hs);
    }

    const wWave = Math.sin(tSec * 5.2) * 3.0 * hs;
    ctx.font = `700 ${Math.max(6, Math.round(7.0 * hs))}px "JetBrains Mono", monospace`;
    for (const sgn of [-1, 1]) {
      ctx.fillStyle = `rgba(${mr}, ${mg}, ${mb}, ${(hAlpha * 0.76).toFixed(3)})`;
      ctx.fillText('~', 6.5 * hs, sgn * 6.5 * hs + wWave * 0.45);
      ctx.fillStyle = `rgba(${or}, ${og}, ${ob}, ${(hAlpha * 0.72).toFixed(3)})`;
      ctx.fillText('~', -3.0 * hs, sgn * 10.6 * hs - wWave * 0.5);
      ctx.fillStyle = `rgba(${dr}, ${dg}, ${db}, ${(hAlpha * 0.64).toFixed(3)})`;
      ctx.fillText('.', -13.5 * hs, sgn * 13.8 * hs + wWave * 0.55);
    }

    ctx.font = `800 ${Math.max(7, Math.round(8.2 * hs))}px "JetBrains Mono", monospace`;
    ctx.fillStyle = `rgba(${or}, ${og}, ${ob}, ${(hAlpha * 0.92).toFixed(3)})`;
    ctx.fillText('S', -2.5 * hs, -1.6 * hs);
    ctx.fillText('@', -4.2 * hs, 1.8 * hs);
    ctx.fillStyle = `rgba(${mr}, ${mg}, ${mb}, ${(hAlpha * 0.90).toFixed(3)})`;
    ctx.fillText('=', 3.6 * hs, -3.0 * hs);
    ctx.fillText('>', 12.2 * hs, -1.4 * hs);
    ctx.fillText('>', 10.5 * hs, 2.8 * hs);
    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(hAlpha * 0.78).toFixed(3)})`;
    ctx.fillText('v', 8.8 * hs, -0.4 * hs);

    ctx.fillStyle = pal.core === '#fffcd0' ? '#fce484' : pal.mid;
    ctx.beginPath();
    ctx.ellipse(4.4 * hs, -2.5 * hs, 2.1 * hs, 1.0 * hs, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();
}

function drawCompanions2D(ctx, companionId, geom, pass, tSec, pal, glowOn) {
  if (!companionId || companionId === 'none') return;
  const { centerX, groundY, bodyH, scaleMul } = geom;
  const s = scaleMul || 1;
  const midY = groundY - bodyH * 0.52;

  if (companionId === 'lina_twin_dragons') {
    const drakePal = ENERGY_TYPES.solar_flame;
    // Blend toward custom glow if non-default, otherwise exact Lina wing_flame palette
    const usePal = pal.id === 'custom_glow' ? pal : drakePal;
    drawSerpentineFlameDragon2D(ctx, 0, geom, pass, tSec, usePal, glowOn);
    drawSerpentineFlameDragon2D(ctx, 1, geom, pass, tSec, usePal, glowOn);
    return;
  }

  ctx.save();

  if (companionId === 'frost_cryo_shards') {
    const count = 6;
    const rx = Math.max(46 * s, bodyH * 0.42);
    for (let i = 0; i < count; i++) {
      const a = tSec * 0.95 + (i / count) * Math.PI * 2;
      const depth = Math.sin(a);
      if ((pass === 'REAR' && depth >= 0) || (pass === 'FRONT' && depth < 0)) continue;
      const x = centerX + Math.cos(a) * rx;
      const y = midY + Math.sin(a * 1.0) * (bodyH * 0.14) + Math.sin(tSec * 2.2 + i) * 6 * s;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(a) * 0.35);
      ctx.fillStyle = pal.mid;
      ctx.strokeStyle = pal.core;
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(0, -10 * s);
      ctx.lineTo(4.2 * s, 0);
      ctx.lineTo(0, 10 * s);
      ctx.lineTo(-4.2 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (companionId === 'moonhowl_astral_wisps') {
    const rx = Math.max(52 * s, bodyH * 0.46);
    for (let i = 0; i < 4; i++) {
      const a = tSec * 1.25 + (i / 4) * Math.PI * 2;
      const depth = Math.sin(a);
      if ((pass === 'REAR' && depth >= 0) || (pass === 'FRONT' && depth < 0)) continue;
      const x = centerX + Math.cos(a) * rx;
      const y = midY + depth * (bodyH * 0.16) + Math.cos(tSec * 2 + i) * 8 * s;
      ctx.save();
      ctx.translate(x, y);
      if (i % 2 === 0) {
        // Spinning crescent chakram
        ctx.rotate(tSec * 4.5 + i);
        ctx.strokeStyle = pal.core;
        ctx.lineWidth = 2.4 * s;
        ctx.beginPath();
        ctx.arc(0, 0, 8 * s, -0.9, 1.4);
        ctx.stroke();
      } else {
        // Astral wisp orb + tail
        ctx.fillStyle = pal.mid;
        ctx.beginPath();
        ctx.arc(0, 0, 4.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.core;
        ctx.beginPath();
        ctx.arc(0, 0, 2.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else if (companionId === 'isoka_lightning_arcs') {
    if (pass === 'FRONT') {
      const rx = Math.max(44 * s, bodyH * 0.36);
      const bucket = Math.floor(tSec * 6);
      for (let i = 0; i < 3; i++) {
        const strong = (bucket + i) % 2 === 0;
        const a0 = (i / 3) * Math.PI * 2 + tSec * 1.1;
        const x0 = centerX + Math.cos(a0) * rx;
        const y0 = midY + Math.sin(a0) * (bodyH * 0.32);
        const x1 = centerX + Math.cos(a0 + 0.9) * (rx * 0.85);
        const y1 = midY + Math.sin(a0 + 0.9) * (bodyH * 0.30);
        ctx.strokeStyle = strong ? pal.core : pal.outer;
        ctx.globalAlpha = strong ? 0.88 : 0.42;
        ctx.lineWidth = (strong ? 1.8 : 1.0) * s;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        for (let k = 1; k <= 3; k++) {
          const t = k / 4;
          const jx = Math.sin(bucket * 9.3 + i * 5 + k * 7) * 7 * s;
          const jy = Math.cos(bucket * 7.1 + i * 3 + k * 5) * 7 * s;
          ctx.lineTo(x0 + (x1 - x0) * t + jx, y0 + (y1 - y0) * t + jy);
        }
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }
  } else if (companionId === 'ronin_sakura_echoes') {
    const count = 8;
    const rx = Math.max(50 * s, bodyH * 0.45);
    for (let i = 0; i < count; i++) {
      const a = tSec * 0.9 + (i / count) * Math.PI * 2;
      const depth = Math.sin(a);
      if ((pass === 'REAR' && depth >= 0) || (pass === 'FRONT' && depth < 0)) continue;
      const x = centerX + Math.cos(a) * rx;
      const y = midY + Math.sin(a * 2 + i) * (bodyH * 0.28);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a * 1.5);
      ctx.fillStyle = i % 3 === 0 ? pal.core : '#fda4af';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5 * s, 2.2 * s, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (companionId === 'brine_abyssal_spray') {
    const rx = Math.max(52 * s, bodyH * 0.44);
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const a = tSec * 1.3 + k * Math.PI + u * Math.PI * 1.1;
        const depth = Math.sin(a);
        const ok = (pass === 'REAR' && depth < 0) || (pass === 'FRONT' && depth >= 0);
        const x = centerX + Math.cos(a) * rx;
        const y = groundY - bodyH * (0.14 + u * 0.42) + depth * 10 * s;
        if (ok) {
          if (!started) { ctx.moveTo(x, y); started = true; }
          else ctx.lineTo(x, y);
        } else {
          started = false;
        }
      }
      ctx.strokeStyle = k === 0 ? pal.mid : pal.outer;
      ctx.lineWidth = 2.6 * s;
      ctx.stroke();
    }
  } else if (companionId === 'conductor_musical_staff') {
    const rx = Math.max(56 * s, bodyH * 0.48);
    // Clutter-capped 3-line orbiting gold staff + 3 floating notes
    for (let l = -1; l <= 1; l++) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * Math.PI * 2 + tSec * 0.7;
        const depth = Math.sin(a);
        const ok = (pass === 'REAR' && depth < 0) || (pass === 'FRONT' && depth >= 0);
        const x = centerX + Math.cos(a) * rx;
        const y = midY + depth * 16 * s + Math.cos(a * 2) * 10 * s + l * 3.8 * s;
        if (ok) {
          if (!started) { ctx.moveTo(x, y); started = true; }
          else ctx.lineTo(x, y);
        } else {
          started = false;
        }
      }
      ctx.strokeStyle = l === 0 ? pal.core : pal.mid;
      ctx.lineWidth = (l === 0 ? 1.5 : 1.0) * s;
      ctx.stroke();
    }
    const notes = ['♪', '♫', '𝄞'];
    ctx.font = `900 ${Math.round(22 * s)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const a = tSec * 1.25 + (i / 3) * Math.PI * 2;
      const depth = Math.sin(a);
      if ((pass === 'REAR' && depth >= 0) || (pass === 'FRONT' && depth < 0)) continue;
      const bounce = Math.sin(tSec * 5.2 + i * 2.1) * 7.5 * s;
      const x = centerX + Math.cos(a) * rx;
      const y = midY + depth * 16 * s + Math.cos(a * 2) * 10 * s - bounce;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(tSec * 4.0 + i * 1.7) * 0.22);
      ctx.lineWidth = 2.6 * s;
      ctx.strokeStyle = 'rgba(15, 6, 32, 0.85)';
      ctx.strokeText(notes[i], 0, 0);
      ctx.fillStyle = pal.core;
      ctx.fillText(notes[i], 0, 0);
      ctx.restore();
    }
  } else if (companionId === 'vespa_wasp_swarm') {
    const count = 6;
    const rx = Math.max(52 * s, bodyH * 0.46);
    for (let i = 0; i < count; i++) {
      const a = tSec * 1.8 + (i / count) * Math.PI * 2;
      const depth = Math.sin(a);
      if ((pass === 'REAR' && depth >= 0) || (pass === 'FRONT' && depth < 0)) continue;
      const x = centerX + Math.cos(a) * rx + Math.sin(tSec * 9 + i) * 3 * s;
      const y = midY - bodyH * 0.10 + Math.sin(a * 2 + i) * 18 * s;
      // Buzzing wings
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.ellipse(x - 2 * s, y - 3 * s, 4 * s, 1.8 * s, -0.5, 0, Math.PI * 2);
      ctx.ellipse(x + 2 * s, y - 3 * s, 4 * s, 1.8 * s, 0.5, 0, Math.PI * 2);
      ctx.fill();
      // Banded hornet body
      ctx.fillStyle = pal.mid;
      ctx.beginPath();
      ctx.ellipse(x, y, 4.2 * s, 2.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.fillRect(x - 1 * s, y - 2 * s, 2 * s, 4 * s);
    }
  } else if (companionId === 'shadow_wraith_orbs') {
    const rx = Math.max(46 * s, bodyH * 0.40);
    for (let i = 0; i < 3; i++) {
      const a = tSec * 1.0 + (i / 3) * Math.PI * 2;
      const depth = Math.sin(a);
      if ((pass === 'REAR' && depth >= 0) || (pass === 'FRONT' && depth < 0)) continue;
      const x = centerX + Math.cos(a) * rx;
      const y = midY - 6 * s + depth * 12 * s + Math.sin(tSec * 2.5 + i) * 7 * s;
      ctx.fillStyle = pal.outer;
      ctx.beginPath();
      ctx.arc(x, y, 6.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(x, y, 2.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawEnergyTether2D(ctx, tetherSpec, geom, pass, tSec, fallbackGlowHex, glowOn) {
  if (pass !== 'FRONT') return;
  if (!tetherSpec || !tetherSpec.route || tetherSpec.route === 'none') return;
  const routeDef = ENERGY_TETHER_ROUTES.find((r) => r.id === tetherSpec.route);
  if (!routeDef || !routeDef.sockets.length) return;

  const pal = resolveEnergyPalette(tetherSpec.energyType, fallbackGlowHex);
  const style = tetherSpec.style || 'arcing_stream';
  const intensity = clamp(tetherSpec.intensity ?? 0.75, 0.2, 1.0);
  const s = geom.scaleMul || 1;
  const sockets = geom.socketsPx || {};

  ctx.save();
  ctx.globalAlpha = 0.28 + intensity * 0.36;

  for (let pIdx = 0; pIdx < routeDef.sockets.length; pIdx++) {
    const [kA, kB] = routeDef.sockets[pIdx];
    const pA = sockets[kA];
    const pB = sockets[kB];
    if (!pA || !pB) continue;
    const [x0, y0] = pA;
    const [x1, y1] = pB;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) continue;
    const nx = -dy / dist;
    const ny = dx / dist;

    if (style === 'taut_filament') {
      ctx.strokeStyle = pal.outer;
      ctx.lineWidth = (2.2 + intensity * 1.4) * s;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.strokeStyle = pal.core;
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    } else if (style === 'crackling_bolt') {
      const segs = 7;
      const bucket = Math.floor(tSec * 10);
      ctx.strokeStyle = pal.outer;
      ctx.lineWidth = (2.4 + intensity * 1.2) * s;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      const pts = [[x0, y0]];
      for (let i = 1; i < segs; i++) {
        const u = i / segs;
        const jitter = Math.sin(bucket * 11.7 + i * 5.3 + pIdx * 3.1) * (8 * intensity) * s * Math.sin(u * Math.PI);
        const px = x0 + dx * u + nx * jitter;
        const py = y0 + dy * u + ny * jitter;
        pts.push([px, py]);
        ctx.lineTo(px, py);
      }
      pts.push([x1, y1]);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.strokeStyle = pal.core;
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
    } else if (style === 'spiral_conduit') {
      const steps = 18;
      for (const phaseOff of [0, Math.PI]) {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const amp = Math.sin(u * Math.PI) * (7.5 * intensity) * s;
          const wave = Math.sin(u * Math.PI * 4 - tSec * 7 + phaseOff + pIdx) * amp;
          const px = x0 + dx * u + nx * wave;
          const py = y0 + dy * u + ny * wave;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = phaseOff === 0 ? pal.mid : pal.outer;
        ctx.lineWidth = (phaseOff === 0 ? 1.8 : 1.3) * s;
        ctx.stroke();
      }
    } else {
      // arcing_stream (delicate quadratic energy wisp + traveling pulses)
      const bow = Math.sin(tSec * 2.6 + pIdx) * 14 * s + 10 * s;
      const cx = (x0 + x1) * 0.5 + nx * bow;
      const cy = (y0 + y1) * 0.5 + ny * bow;
      ctx.strokeStyle = pal.outer;
      ctx.lineWidth = (1.5 + intensity * 0.8) * s;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();

      ctx.strokeStyle = pal.core;
      ctx.lineWidth = 0.75 * s;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();

      // 2 delicate traveling conduit beads along the quadratic curve
      for (let b = 0; b < 2; b++) {
        const u = (tSec * 1.1 + b * 0.5 + pIdx * 0.25) % 1;
        const mu = 1 - u;
        const bx = mu * mu * x0 + 2 * mu * u * cx + u * u * x1;
        const by = mu * mu * y0 + 2 * mu * u * cy + u * u * y1;
        ctx.fillStyle = pal.mid;
        ctx.beginPath();
        ctx.arc(bx, by, (1.5 + intensity * 0.55) * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Anchored delicate socket ignition sparks at endpoints
    for (const [ex, ey] of [[x0, y0], [x1, y1]]) {
      ctx.fillStyle = pal.mid;
      ctx.beginPath();
      ctx.arc(ex, ey, (1.7 + intensity * 0.7) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(ex, ey, (0.9 + intensity * 0.35) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBodyOverlayFx2D(ctx, overlaySpec, geom, pass, tSec, fallbackGlowHex, glowOn) {
  if (!overlaySpec || !overlaySpec.type || overlaySpec.type === 'none') return;
  const layerPass = overlaySpec.layerPass || 'wrap';
  if (layerPass === 'front' && pass !== 'FRONT') return;
  if (layerPass === 'rim' && pass !== 'REAR') return;

  const pal = resolveEnergyPalette(overlaySpec.energyType, fallbackGlowHex);
  const intensity = clamp(overlaySpec.intensity ?? 0.65, 0.2, 1.0);
  const { centerX, groundY, bodyH, bodyW, scaleMul } = geom;
  const s = scaleMul || 1;
  const rx = Math.max(24 * s, (bodyW || bodyH * 0.55) * 0.34);
  const midY = groundY - bodyH * 0.50;
  const type = overlaySpec.type;

  ctx.save();
  ctx.globalAlpha = (pass === 'REAR' ? 0.52 : 0.72) * (0.45 + intensity * 0.55);

  if (type === 'flame_ribbons') {
    // 1:1 Combat Sandbox rising thermal ASCII sparks + multi-stop fiery shimmer wrapping body
    const sparkCount = Math.round(14 + intensity * 12);
    const flameGlyphs = ['^', '*', '\'', '.', '~', '*'];
    ctx.font = `700 ${Math.round(10.5 * s)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < sparkCount; i++) {
      const life = ((tSec * 0.55 + i * 0.13) % 1.0);
      const ang = i * 2.1 + tSec * 1.4 + life * 2.4;
      const depth = Math.sin(ang);
      if (layerPass === 'wrap' && ((pass === 'REAR' && depth >= 0) || (pass === 'FRONT' && depth < 0))) continue;
      const sx = centerX + Math.cos(ang) * rx * (0.65 + (1 - life) * 0.55);
      const sy = groundY - bodyH * (0.06 + life * 0.92);
      ctx.fillStyle = life < 0.25 ? pal.core : (life < 0.55 ? pal.mid : (life < 0.82 ? pal.outer : pal.deep));
      ctx.fillText(flameGlyphs[(i + Math.floor(tSec * 5)) % flameGlyphs.length], sx, sy);
    }
    // Keep ribbon curves strictly behind the character silhouette (REAR pass) so they frame rather than slash across face/torso
    if (pass === 'REAR') {
      const strands = Math.round(2 + intensity * 1.5);
      for (let i = 0; i < strands; i++) {
        ctx.beginPath();
        for (let k = 0; k <= 14; k++) {
          const u = k / 14;
          const a = u * Math.PI * 2.1 + tSec * 2.4 + i * 2.1;
          const x = centerX + Math.sin(a) * rx * (0.94 + (1 - u) * 0.42);
          const y = groundY - bodyH * (0.10 + u * 0.78);
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = pal.deep;
        ctx.lineWidth = (1.9 + intensity * 0.8) * s;
        ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? pal.mid : pal.outer;
        ctx.lineWidth = (0.9 + intensity * 0.4) * s;
        ctx.stroke();
      }
    }
  } else if (type === 'rime_frost') {
    // 1:1 Combat Sandbox sub-zero spiraling frost mist & twinkling diamond crystals
    const mistGlyphs = ['*', '+', '·', '~', '*', ':', '✦'];
    const count = Math.round(14 + intensity * 14);
    ctx.font = `700 ${Math.round(10.2 * s)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < count; i++) {
      const phase = (tSec * 0.32 + i * 0.17) % 1;
      const a = tSec * 0.85 + i * 1.9 + phase * Math.PI * 1.8;
      const depth = Math.sin(a);
      if (layerPass === 'wrap' && ((pass === 'REAR' && depth >= 0) || (pass === 'FRONT' && depth < 0))) continue;
      const x = centerX + Math.cos(a) * rx * (0.78 + Math.sin(phase * Math.PI) * 0.42);
      const y = groundY - bodyH * (0.08 + phase * 0.86);
      const twinkle = Math.sin(tSec * 3.8 + i * 1.7);
      ctx.fillStyle = twinkle > 0.65 ? '#ffffff' : (twinkle > 0 ? pal.core : pal.mid);
      ctx.fillText(mistGlyphs[(i + Math.floor(tSec * 2.4)) % mistGlyphs.length], x, y);
    }
  } else if (type === 'lightning_sheath') {
    const bucket = Math.floor(tSec * 8);
    const arcs = Math.round(2 + intensity * 2);
    for (let i = 0; i < arcs; i++) {
      const yBase = groundY - bodyH * (0.24 + (i / arcs) * 0.56);
      ctx.strokeStyle = (bucket + i) % 2 === 0 ? pal.core : pal.mid;
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(centerX - rx * 0.75, yBase);
      for (let k = 1; k <= 3; k++) {
        const u = k / 4;
        const jy = Math.sin(bucket * 9 + i * 4 + k * 7) * 7 * s;
        ctx.lineTo(centerX - rx * 0.75 + rx * 1.5 * u, yBase + jy);
      }
      ctx.lineTo(centerX + rx * 0.75, yBase);
      ctx.stroke();
    }
  } else if (type === 'astral_starlight' || type === 'ember_sparks' || type === 'venom_haze') {
    const count = Math.round(6 + intensity * 7);
    const glyph = type === 'astral_starlight' ? '✦' : (type === 'ember_sparks' ? '*' : '·');
    ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    for (let i = 0; i < count; i++) {
      const u = (tSec * (type === 'ember_sparks' ? 0.65 : 0.32) + i / count) % 1;
      const x = centerX + Math.sin(i * 3.1 + tSec * 1.2) * rx * 1.05;
      const y = groundY - bodyH * (0.08 + u * 0.84);
      ctx.fillStyle = i % 3 === 0 ? pal.core : pal.mid;
      ctx.fillText(glyph, x, y);
    }
  } else if (type === 'golden_notes') {
    const notes = ['♪', '♫', '✦'];
    const count = Math.round(4 + intensity * 3);
    ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    for (let i = 0; i < count; i++) {
      const u = (tSec * 0.35 + i / count) % 1;
      const x = centerX + Math.cos(i * 2.4 + tSec * 1.4) * rx * 1.05;
      const y = groundY - bodyH * (0.14 + u * 0.72);
      ctx.fillStyle = i % 2 === 0 ? pal.core : pal.mid;
      ctx.fillText(notes[i % notes.length], x, y);
    }
  } else if (type === 'abyssal_spray') {
    const count = Math.round(6 + intensity * 5);
    for (let i = 0; i < count; i++) {
      const u = (tSec * 0.7 + i / count) % 1;
      const x = centerX + Math.sin(i * 4.2 + tSec) * rx;
      const y = groundY - bodyH * (0.82 - u * 0.74);
      ctx.strokeStyle = i % 2 === 0 ? pal.core : pal.mid;
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 6 * s);
      ctx.stroke();
    }
  } else if (type === 'bloodlust_aura') {
    // Pulsing crimson silhouette heat-rim
    const pulse = 1 + Math.sin(tSec * 4.2) * 0.05;
    ctx.strokeStyle = pal.outer;
    ctx.lineWidth = (2.0 + intensity * 1.4) * s;
    ctx.beginPath();
    ctx.ellipse(centerX, midY, rx * 1.15 * pulse, bodyH * 0.44 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = pal.core;
    ctx.lineWidth = 1.0 * s;
    ctx.setLineDash([5 * s, 6 * s]);
    ctx.beginPath();
    ctx.ellipse(centerX, midY, rx * 0.96 * pulse, bodyH * 0.38 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

const MODULAR_FLOOR_GLOW_LRU = new Map();
const MAX_MODULAR_FLOOR_GLOW_STAMPS = 32;

function getModularFloorGlowStamp(mr, mg, mb, or, og, ob, glowOn) {
  const key = `${mr},${mg},${mb}|${or},${og},${ob}|${glowOn ? 1 : 0}`;
  if (MODULAR_FLOOR_GLOW_LRU.has(key)) {
    const hit = MODULAR_FLOOR_GLOW_LRU.get(key);
    MODULAR_FLOOR_GLOW_LRU.delete(key);
    MODULAR_FLOOR_GLOW_LRU.set(key, hit);
    return hit;
  }
  if (typeof document === 'undefined') return null;
  const size = 64;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (octx && typeof octx.createImageData === 'function' && typeof octx.putImageData === 'function') {
    const a0 = glowOn ? 0.36 : 0.22;
    const aMid = glowOn ? 0.18 : 0.10;
    try {
      const img = octx.createImageData(size, size);
      const d = img.data;
      if (d && d.length >= size * size * 4) {
        const half = (size - 1) * 0.5;
        for (let y = 0; y < size; y++) {
          const dy = (y - half) / half;
          for (let x = 0; x < size; x++) {
            const dx = (x - half) / half;
            const dist = Math.hypot(dx, dy);
            if (dist > 1.0) continue;
            const t = dist <= 0.08 ? 0 : Math.min(1, (dist - 0.08) / 0.92);
            const idx = (y * size + x) * 4;
            if (t <= 0.5) {
              const f = t / 0.5;
              d[idx] = mr + (or - mr) * f;
              d[idx + 1] = mg + (og - mg) * f;
              d[idx + 2] = mb + (ob - mb) * f;
              d[idx + 3] = Math.round((a0 + (aMid - a0) * f) * 255);
            } else {
              const f = (t - 0.5) / 0.5;
              d[idx] = or;
              d[idx + 1] = og;
              d[idx + 2] = ob;
              d[idx + 3] = Math.round(aMid * (1 - f) * 255);
            }
          }
        }
        octx.putImageData(img, 0, 0);
      }
    } catch {}
  }
  if (MODULAR_FLOOR_GLOW_LRU.size >= MAX_MODULAR_FLOOR_GLOW_STAMPS) {
    const oldestKey = MODULAR_FLOOR_GLOW_LRU.keys().next().value;
    if (oldestKey !== undefined) {
      const old = MODULAR_FLOOR_GLOW_LRU.get(oldestKey);
      if (old) { old.width = 0; old.height = 0; }
      MODULAR_FLOOR_GLOW_LRU.delete(oldestKey);
    }
  }
  MODULAR_FLOOR_GLOW_LRU.set(key, off);
  return off;
}

export function drawModularAmbientFloorGlow2D(ctx, fxSpec, geom, tSec = 0, opts = {}) {
  if (!fxSpec || !geom) return;
  const glowOn = opts.glowOn !== false;
  const fallbackGlow = fxSpec.glowHex || '#38bdf8';
  const pal = resolveEnergyPalette(
    fxSpec.bodyOverlayFx?.energyType && fxSpec.bodyOverlayFx.energyType !== 'match_glow'
      ? fxSpec.bodyOverlayFx.energyType
      : (fxSpec.energyTether?.route && fxSpec.energyTether.route !== 'none' ? fxSpec.energyTether.energyType : 'match_glow'),
    fallbackGlow
  );
  const { centerX, groundY, bodyW, scaleMul } = geom;
  const s = scaleMul || 1;
  const pulse = 1 + Math.sin(tSec * 3.1) * 0.06;
  const rx = Math.max(58 * s, (bodyW || 150 * s) * 0.56) * pulse;
  const ry = rx * 0.34;
  const [or, og, ob] = hexToRgbLocal(pal.outer);
  const [mr, mg, mb] = hexToRgbLocal(pal.mid);

  const glowStamp = getModularFloorGlowStamp(mr, mg, mb, or, og, ob, glowOn);
  if (glowStamp) {
    ctx.drawImage(glowStamp, centerX - rx, groundY + 2 * s - ry, rx * 2, ry * 2);
  }

  // Subtle floor ASCII shimmer specks matching Sandbox's ambient floor light
  ctx.save();
  ctx.font = `700 ${Math.round(9.5 * s)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + tSec * 0.45;
    const rFrac = 0.38 + ((i * 37) % 50) / 100;
    ctx.fillStyle = `rgba(${mr}, ${mg}, ${mb}, ${(0.42 + Math.sin(tSec * 3 + i) * 0.20).toFixed(3)})`;
    ctx.fillText(rFrac < 0.55 ? ':' : '.', centerX + Math.cos(a) * rx * rFrac, groundY + 2 * s + Math.sin(a) * ry * rFrac);
  }
  ctx.restore();
}

export function drawModularCharacterFx2D(ctx, fxSpec, geom, pass, tSec = 0, opts = {}) {
  if (!fxSpec || !geom) return;
  const glowOn = opts.glowOn !== false;
  const fallbackGlow = fxSpec.glowHex || '#38bdf8';
  const compTint = (typeof fxSpec.companionTintHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(fxSpec.companionTintHex))
    ? fxSpec.companionTintHex
    : null;
  const compAccent = (typeof fxSpec.companionAccentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(fxSpec.companionAccentHex))
    ? fxSpec.companionAccentHex
    : null;
  const compPal = compTint
    ? resolveEnergyPalette('match_glow', compTint)
    : resolveEnergyPalette(fxSpec.companionEnergyType || 'match_glow', fallbackGlow);
  if (compTint && compAccent) {
    compPal.core = compAccent;
  }

  drawBodyOverlayFx2D(ctx, fxSpec.bodyOverlayFx, geom, pass, tSec, fallbackGlow, glowOn);
  drawCompanions2D(ctx, fxSpec.companions, geom, pass, tSec, compPal, glowOn);
  drawEnergyTether2D(ctx, fxSpec.energyTether, geom, pass, tSec, fallbackGlow, glowOn);
}
