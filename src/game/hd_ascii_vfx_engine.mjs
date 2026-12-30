/**
 * KIZUNA — Universal High-Definition 3D-to-ASCII Volumetric Projectile & Spell Engine (HD-ASCII)
 *
 * Replaces coarse white ASCII text lumps (`===*===`) with sculpted 3D-lit volumetric forms
 * rasterized into ultra-fine 24-bit shaded ASCII micro-glyph stamps (`36x22` to `44x26` cells).
 *
 * Design Benchmark: Diablo II RotW / PoE2 / SC2 / Dota 2 spell recognition rendered strictly
 * in painterly ASCII lettering:
 *   - Analytical 3D SDF silhouette + true surface normals (nx, ny, nz)
 *   - Directional key light + specular ridge + Fresnel rim light + deep ambient occlusion core
 *   - Exclusive 5-stop 24-bit chromatic pigment ramps per element (ZERO blown-out white blobs)
 *   - Kirby 36-fusion dual-element rim-blending (primary 3D body + secondary elemental aura/rim)
 *   - Pre-allocated ring-buffer tapered ASCII glyph wakes (zero per-frame GC allocations)
 *   - ZERO canvas filter passes, ZERO blurred drop halos — 100% LRU-cached offscreen stamp drawImage blits
 */

import { resolveProjectileScaleProfile, getProjectileScaleAudit } from './scale_projection_contract.mjs';

export { getProjectileScaleAudit };

// Pure structural/painterly ASCII symbol ramp (ZERO [A-Za-z0-9] letters or digits)
const HD_GLYPH_RAMP = " .'`^\",:;~+_-=<>!*#%@▓";

const _HD_STAMP_CACHE = new Map();
const _MAX_HD_STAMPS = 220;

// 5-Stop 24-Bit Elemental Pigment Ramps: [deepShadow, darkBody, midBody, brightLight, specularPinpoint]
export const HD_ELEMENT_RAMPS = Object.freeze({
  fire: {
    stops: [[64, 14, 6], [202, 48, 16], [249, 115, 22], [253, 224, 71], [255, 252, 232]],
    wakeGlyphs: ['*', '+', '~', ':', '.'],
    groundGlowRgba: 'rgba(249, 115, 22, 0.24)',
  },
  ice: {
    stops: [[8, 34, 62], [14, 116, 178], [56, 189, 248], [165, 232, 255], [236, 252, 255]],
    wakeGlyphs: ['*', '+', '~', ':', '.'],
    groundGlowRgba: 'rgba(56, 189, 248, 0.20)',
  },
  lightning: {
    stops: [[24, 18, 68], [67, 56, 202], [96, 165, 250], [186, 230, 253], [240, 249, 255]],
    wakeGlyphs: ['/', '\\', '~', '-', '.'],
    groundGlowRgba: 'rgba(99, 102, 241, 0.22)',
  },
  poison: {
    stops: [[6, 36, 18], [21, 128, 61], [34, 197, 94], [163, 230, 53], [236, 252, 203]],
    wakeGlyphs: ['*', '~', ':', ',', '.'],
    groundGlowRgba: 'rgba(34, 197, 94, 0.19)',
  },
  void: {
    stops: [[10, 4, 22], [76, 29, 149], [147, 51, 234], [216, 132, 252], [250, 224, 255]],
    wakeGlyphs: ['@', '%', '~', ':', '.'],
    groundGlowRgba: 'rgba(168, 85, 247, 0.22)',
  },
  holy: {
    stops: [[58, 34, 8], [161, 98, 7], [217, 166, 48], [253, 224, 71], [255, 251, 224]],
    wakeGlyphs: ['+', '*', ':', '.', '`'],
    groundGlowRgba: 'rgba(234, 179, 8, 0.20)',
  },
  wind: {
    stops: [[8, 44, 38], [15, 118, 110], [45, 212, 191], [153, 246, 228], [236, 253, 245]],
    wakeGlyphs: ['>', '~', '-', ':', '.'],
    groundGlowRgba: 'rgba(45, 212, 191, 0.17)',
  },
  prism: {
    stops: [[18, 38, 64], [14, 148, 176], [245, 158, 11], [125, 211, 252], [254, 243, 199]],
    wakeGlyphs: ['<>', '*', '+', ':', '.'],
    groundGlowRgba: 'rgba(56, 189, 248, 0.19)',
  },
  bomb: {
    stops: [[22, 24, 32], [58, 66, 82], [116, 128, 148], [234, 140, 28], [254, 240, 138]],
    wakeGlyphs: ['*', '#', '~', ':', '.'],
    groundGlowRgba: 'rgba(234, 88, 12, 0.20)',
  },
  physical: {
    stops: [[28, 32, 42], [78, 88, 108], [148, 163, 184], [216, 180, 92], [248, 242, 222]],
    wakeGlyphs: ['=', '-', ':', '.', '`'],
    groundGlowRgba: 'rgba(212, 169, 56, 0.15)',
  },
  hostile_crimson: {
    stops: [[38, 6, 14], [136, 19, 55], [225, 29, 72], [251, 113, 133], [255, 228, 230]],
    wakeGlyphs: ['*', '+', '~', ':', '.'],
    groundGlowRgba: 'rgba(225, 29, 72, 0.22)',
  },
});

const DROP_SKILL_TO_ARCHETYPE = Object.freeze({
  FIRE: { archetype: 'fireball_meteor', element: 'fire' },
  ICE: { archetype: 'frost_lance', element: 'ice' },
  HOMING: { archetype: 'void_wraith_eye', element: 'void' },
  PIERCE: { archetype: 'lightning_rail', element: 'lightning' },
  TRI: { archetype: 'venom_stinger', element: 'poison' },
  SPLIT: { archetype: 'prism_sawblade', element: 'prism' },
  RAPID: { archetype: 'wind_needles', element: 'wind' },
  BOMB: { archetype: 'siege_bomb', element: 'bomb' },
  // Legacy / alias IDs mapped gracefully
  POISON: { archetype: 'venom_stinger', element: 'poison' },
  LIGHTNING: { archetype: 'lightning_rail', element: 'lightning' },
  PRISM: { archetype: 'prism_sawblade', element: 'prism' },
  VOID: { archetype: 'void_wraith_eye', element: 'void' },
  WIND: { archetype: 'wind_needles', element: 'wind' },
  NEEDLE: { archetype: 'venom_stinger', element: 'poison' },
  CUTTER: { archetype: 'prism_sawblade', element: 'prism' },
  SPARK: { archetype: 'lightning_rail', element: 'lightning' },
  STONE: { archetype: 'siege_bomb', element: 'bomb' },
});

const WEAPON_TO_ARCHETYPE = Object.freeze({
  Sword: 'sword_crescent',
  Greatsword: 'sword_crescent',
  Katana: 'sword_crescent',
  Axe: 'sword_crescent',
  Dagger: 'dagger_dart',
  Bow: 'dagger_dart',
  Crossbow: 'dagger_dart',
  Spear: 'spear_thrust',
  Polearm: 'spear_thrust',
  Hammer: 'hammer_shockwave',
  Mace: 'hammer_shockwave',
  Fist: 'hammer_shockwave',
  Staff: 'arcane_orb',
  Wand: 'arcane_orb',
  Grimoire: 'void_wraith_eye',
});

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

function sampleRamp(stops, t) {
  const ct = clamp01(t);
  const scaled = ct * (stops.length - 1);
  const i0 = Math.min(stops.length - 2, Math.floor(scaled));
  const f = scaled - i0;
  const a = stops[i0];
  const b = stops[i0 + 1];
  return [
    (a[0] + (b[0] - a[0]) * f) | 0,
    (a[1] + (b[1] - a[1]) * f) | 0,
    (a[2] + (b[2] - a[2]) * f) | 0,
  ];
}

function makeOffscreen(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

/**
 * Analytical 3D volumetric shape evaluator in normalized projectile coordinates:
 *   u in [-1, 1] along forward flight direction (+u is nose/tip, -u is tail)
 *   v in [-1, 1] across lateral width
 * Returns null if outside silhouette, or `{ z, nx, ny, nz, matBias, rimBoost, edgeChar }`
 * where `z` in [0, 1] is 3D relief depth and `matBias` shifts color stop (e.g. dark core, brass band, glowing tip).
 */
function evaluate3DProjectileVoxel(archetype, u, v, frameIdx) {
  const phase = frameIdx * Math.PI * 0.5;
  const absV = Math.abs(v);

  if (archetype === 'fireball_meteor') {
    // Asymmetric turbulent combustion comet: swept teardrop snout (+u), incandescent inner throat,
    // dark soot/smoke outer shell ridge for flagstone contrast, and forked curling flame tongues aft (-u).
    // Deliberately avoids any centered spherical "balloon" silhouette.
    const wobble = Math.sin(phase * 1.15) * 0.05;
    const uHead = u - 0.34;
    // Teardrop nose narrows sharply forward (+u) and broadens into turbulent shoulders aft (-u)
    const noseT = clamp01((0.92 - u) / 0.88);
    const tearHalfW = u <= 0.92 && u >= -0.05
      ? Math.pow(noseT, 0.56) * (0.48 + Math.sin(u * 13 + phase * 1.4) * 0.07 + Math.cos(v * 9 - phase) * 0.04)
      : 0;
    const headShiftV = Math.sin((u - 0.1) * 6.5 + phase) * 0.055 + wobble;
    const distHeadV = Math.abs(v - headShiftV);
    if (tearHalfW > 0.03 && distHeadV <= tearHalfW) {
      const radial = distHeadV / tearHalfW;
      const z = Math.sqrt(Math.max(0.02, 1 - radial * radial));
      // Asymmetric internal convection curl (bright golden throat off-center toward leading core)
      const throatDist = Math.hypot((u - 0.42) * 1.35, (v - headShiftV * 0.5) * 1.9);
      const eddy = Math.sin(u * 17 - v * 11 + phase * 1.7) * Math.cos(u * 9 + v * 15 - phase);
      const isSootRim = radial > 0.82 && eddy < 0.18 && u < 0.62;
      const isThroat = throatDist < 0.42 || (radial < 0.38 && eddy > 0.05);
      const matBias = isSootRim ? -0.44 : (isThroat ? 0.38 : 0.06 + eddy * 0.18);
      return {
        z: z * (0.72 + (1 - noseT) * 0.24),
        nx: uHead * 0.85,
        ny: (v - headShiftV) * 1.45,
        nz: z * 1.05,
        matBias,
        rimBoost: isSootRim ? 0.08 : 0.42,
        edgeChar: isSootRim ? (v > headShiftV ? '~' : '^') : (radial > 0.72 && eddy > 0.2 ? '*' : null),
      };
    }
    // Forked, curling flame tongues tearing backward from the combustion shoulder
    if (u < 0.32 && u >= -0.98) {
      const tailT = clamp01((0.32 - u) / 1.30);
      // Primary upper/lower tongues peel apart asymmetrically with rolling phase
      const forkGap = 0.08 + tailT * 0.24 + Math.sin(u * 8.5 + phase * 1.5) * 0.06;
      const curlCenterA = forkGap + Math.sin(u * 10 - phase * 1.8) * 0.11 * tailT;
      const curlCenterB = -forkGap * 0.78 + Math.cos(u * 12 + phase * 1.4) * 0.12 * tailT;
      const coreDrift = Math.sin(u * 9 + phase * 1.2) * 0.09 * tailT;
      const halfA = Math.max(0.05, (0.28 - tailT * 0.17) + Math.sin(u * 15 + phase) * 0.05);
      const halfB = Math.max(0.05, (0.24 - tailT * 0.16) + Math.cos(u * 13 - phase) * 0.05);
      const halfMid = Math.max(0.04, 0.30 * (1 - tailT * 0.85));

      const dA = Math.abs(v - curlCenterA);
      const dB = Math.abs(v - curlCenterB);
      const dM = Math.abs(v - coreDrift);

      let density = 0;
      let localNy = 0;
      let sootEdge = false;
      if (dM < halfMid) {
        density = Math.max(density, (1 - dM / halfMid) * (1 - tailT * 0.42));
        localNy = (v - coreDrift) * 1.3;
      }
      if (dA < halfA && tailT < 0.92) {
        const l = (1 - dA / halfA) * (1 - tailT * 0.50);
        if (l > density) {
          density = l;
          localNy = (v - curlCenterA) * 1.7;
          sootEdge = dA > halfA * 0.66;
        }
      }
      if (dB < halfB && tailT < 0.86) {
        const l = (1 - dB / halfB) * (1 - tailT * 0.55);
        if (l > density) {
          density = l;
          localNy = (v - curlCenterB) * 1.7;
          sootEdge = dB > halfB * 0.66;
        }
      }
      const lick = Math.sin(v * 16 + u * 11 + phase * 1.6) * 0.14;
      if (density + lick > 0.18) {
        const soot = sootEdge && tailT > 0.32;
        return {
          z: clamp01(density * 0.72),
          nx: -0.45,
          ny: localNy,
          nz: Math.max(0.28, density),
          matBias: soot ? -0.42 : (0.16 - tailT * 0.48 + lick * 0.4),
          rimBoost: soot ? 0.06 : 0.28,
          edgeChar: soot ? '~' : (tailT > 0.68 && Math.abs(v) > 0.16 ? ',' : null),
        };
      }
    }
    return null;
  }

  if (archetype === 'frost_lance') {
    // Faceted 3D hexagonal crystal spearhead (+0.96 tip) + twin swept crystal fins + faceted shaft
    if (u >= -0.05 && u <= 0.98) {
      const t = (u + 0.05) / 1.03; // 0 at base -> 1 at tip
      const halfW = (1 - t) * 0.46 + (t < 0.25 ? t * 0.42 : 0);
      if (absV <= halfW) {
        const facet = 1 - absV / Math.max(0.04, halfW);
        const ridgeZ = 0.28 + facet * 0.72;
        return {
          z: ridgeZ,
          nx: 0.22,
          ny: (v >= 0 ? 1 : -1) * 0.68, // sharp planar crystal facets!
          nz: 0.70,
          matBias: facet > 0.78 ? 0.30 : (facet < 0.22 ? -0.18 : 0.06),
          rimBoost: 0.55,
          edgeChar: absV > halfW * 0.74 ? (v > 0 ? '/' : '\\') : null,
        };
      }
    }
    // Swept rear crystal guard fins & cold vapor shaft
    if (u >= -0.88 && u < 0.05) {
      const finZone = u > -0.34 ? (0.48 - (-0.05 - u) * 0.85) : 0.15 * ((u + 0.88) / 0.54);
      const halfW = Math.max(0.08, finZone);
      if (absV <= halfW) {
        const f = 1 - absV / halfW;
        return {
          z: f * 0.55,
          nx: -0.2,
          ny: (v >= 0 ? 0.55 : -0.55),
          nz: 0.78,
          matBias: u < -0.45 ? -0.22 : 0.10,
          rimBoost: 0.38,
        };
      }
    }
    return null;
  }

  if (archetype === 'siege_bomb') {
    // Heavy 3D riveted iron warhead sphere + equatorial brass collar + sparking rear rope fuse!
    const du = (u - 0.10) * 1.48;
    const dv = v * 1.38;
    const r2 = du * du + dv * dv;
    if (r2 <= 0.86) {
      const z = Math.sqrt(Math.max(0.01, 0.86 - r2));
      const isBrassBand = Math.abs(du) < 0.14;
      const isRivet = isBrassBand && Math.abs(Math.sin(dv * 9)) > 0.76;
      return {
        z,
        nx: du,
        ny: dv,
        nz: z * 1.25,
        matBias: isRivet ? 0.42 : (isBrassBand ? 0.22 : -0.30),
        rimBoost: 0.20,
      };
    }
    // Iron fuse neck & curved rope fuse with incandescent spark starburst at (-0.82, -0.26)
    const fuseY = -0.14 - Math.sin(clamp01((-0.45 - u) / 0.5) * Math.PI * 0.75) * 0.24;
    if (u < -0.42 && u > -0.86 && Math.abs(v - fuseY) < 0.11) {
      return { z: 0.45, nx: 0, ny: (v - fuseY) * 6, nz: 0.8, matBias: 0.08, rimBoost: 0.1 };
    }
    const sdu = u + 0.84;
    const sdv = v + 0.34;
    const sr = Math.hypot(sdu, sdv);
    const sparkAng = Math.atan2(sdv, sdu) + phase * 0.8;
    const starR = 0.18 + Math.abs(Math.cos(sparkAng * 3)) * 0.16;
    if (sr < starR) {
      return { z: 0.92, nx: sdu, ny: sdv, nz: 0.95, matBias: 0.55, rimBoost: 0.6 };
    }
    return null;
  }

  if (archetype === 'venom_stinger') {
    // Barbed 3D stinger needle forward + glossy bulbous venom sac mid + dorsal barbs
    if (u >= 0.08 && u <= 0.98) {
      const t = (u - 0.08) / 0.90;
      const halfW = (1 - t) * 0.30;
      if (absV <= halfW) {
        const f = 1 - absV / Math.max(0.03, halfW);
        return { z: 0.4 + f * 0.6, nx: 0.3, ny: v * 2.2, nz: 0.75, matBias: 0.25, rimBoost: 0.45 };
      }
    }
    // Bulbous organic venom sac centered at (-0.18, 0)
    const du = (u + 0.16) * 1.95;
    const dv = v * 1.85;
    const r2 = du * du + dv * dv;
    if (r2 < 0.82) {
      const z = Math.sqrt(Math.max(0.01, 0.82 - r2));
      const bubble = Math.sin(u * 15 + phase) * Math.cos(v * 14);
      return { z, nx: du, ny: dv, nz: z * 1.1, matBias: bubble > 0.3 ? 0.24 : -0.06, rimBoost: 0.42 };
    }
    // Swept chitin barbs
    if (u >= -0.78 && u <= -0.02) {
      const barbCenter = 0.22 + (-0.02 - u) * 0.52;
      if (Math.abs(absV - barbCenter) < 0.11 && u > -0.68) {
        return { z: 0.52, nx: -0.35, ny: v > 0 ? 0.7 : -0.7, nz: 0.65, matBias: -0.22, rimBoost: 0.3 };
      }
    }
    return null;
  }

  if (archetype === 'lightning_rail') {
    // Jagged 3D ionized plasma spear + twin orbiting helical arc strands
    const zig = Math.sin(u * 14 + phase * 1.8) * 0.12;
    const coreW = 0.22 * (1 - Math.abs(u) * 0.52) + 0.04;
    if (Math.abs(v - zig) <= coreW) {
      const f = 1 - Math.abs(v - zig) / coreW;
      return { z: 0.45 + f * 0.55, nx: 0.15, ny: (v - zig) * 3.5, nz: 0.85, matBias: 0.22 + f * 0.22, rimBoost: 0.60 };
    }
    // Twin helical lightning arcs weaving around the central rail
    const arc1 = Math.sin(u * 7.5 + phase) * 0.46 * (1 - u * u * 0.45);
    const arc2 = -Math.sin(u * 7.5 + phase + 0.9) * 0.46 * (1 - u * u * 0.45);
    if (Math.abs(v - arc1) < 0.095 || Math.abs(v - arc2) < 0.095) {
      return { z: 0.68, nx: 0, ny: v, nz: 0.9, matBias: 0.08, rimBoost: 0.55 };
    }
    return null;
  }

  if (archetype === 'prism_sawblade') {
    // Spinning 3D 8-toothed crystal-steel buzzsaw disc with recessed dark rune hub!
    const r = Math.hypot(u, v);
    const ang = Math.atan2(v, u) + phase * 0.65;
    const sawTooth = 0.62 + 0.24 * Math.pow((Math.sin(ang * 8) * 0.5 + 0.5), 0.7);
    if (r <= sawTooth) {
      if (r < 0.24) {
        // Recessed glowing crystal center hub
        const z = Math.sqrt(Math.max(0.01, 0.24 * 0.24 - r * r)) * 3.2;
        return { z, nx: u * 2, ny: v * 2, nz: 0.9, matBias: 0.32, rimBoost: 0.5 };
      }
      const ringGroove = Math.abs(r - 0.44) < 0.06;
      const isToothEdge = r > 0.60;
      const bevelZ = isToothEdge ? 0.35 : (ringGroove ? 0.28 : 0.72);
      return {
        z: bevelZ,
        nx: Math.cos(ang) * 0.6,
        ny: Math.sin(ang) * 0.6,
        nz: 0.75,
        matBias: isToothEdge ? 0.26 : (ringGroove ? -0.32 : 0.04),
        rimBoost: 0.48,
      };
    }
    return null;
  }

  if (archetype === 'void_wraith_eye') {
    // Menacing 3D black-hole singularity with dark center, bright violet accretion ring, and vertical slit eye!
    const r = Math.hypot(u * 1.05, v * 1.05);
    // Tilted accretion disc halo
    const discR = Math.hypot(u * 0.95, v * 2.15 + u * 0.42);
    if (r < 0.56) {
      const z = Math.sqrt(Math.max(0.01, 0.56 * 0.56 - r * r)) * 1.75;
      // Vertical slit pupil in the core
      const isSlit = Math.abs(u) < 0.08 && Math.abs(v) < 0.34;
      const isEventHorizonEdge = r > 0.41;
      return {
        z,
        nx: u * 1.6,
        ny: v * 1.6,
        nz: z,
        matBias: isSlit ? 0.48 : (isEventHorizonEdge ? 0.28 : -0.58),
        rimBoost: 0.62,
      };
    }
    if (discR > 0.52 && discR < 0.96) {
      const swirl = Math.sin(Math.atan2(v, u) * 5 - phase * 1.4) * 0.14;
      return {
        z: 0.45 + swirl,
        nx: u,
        ny: v,
        nz: 0.65,
        matBias: 0.16 + swirl,
        rimBoost: 0.52,
      };
    }
    return null;
  }

  if (archetype === 'wind_needles') {
    // Swept 3D aerodynamic twin-wing jade chevron blade
    const wingY = absV;
    const leadU = 0.88 - wingY * 1.25;
    const trailU = 0.22 - wingY * 1.10;
    if (u <= leadU && u >= trailU && wingY <= 0.86) {
      const chord = clamp01((u - trailU) / Math.max(0.08, leadU - trailU));
      return {
        z: 0.35 + Math.sin(chord * Math.PI) * 0.65,
        nx: 0.55,
        ny: v > 0 ? 0.45 : -0.45,
        nz: 0.72,
        matBias: chord > 0.72 ? 0.32 : -0.08,
        rimBoost: 0.52,
        edgeChar: chord > 0.82 ? (v > 0 ? '\\' : '/') : null,
      };
    }
    // Inner secondary chevron
    const lead2 = 0.18 - wingY * 1.15;
    const trail2 = -0.32 - wingY * 1.05;
    if (u <= lead2 && u >= trail2 && wingY <= 0.56) {
      const chord = clamp01((u - trail2) / Math.max(0.08, lead2 - trail2));
      return { z: 0.30 + chord * 0.45, nx: 0.4, ny: v, nz: 0.75, matBias: 0.05, rimBoost: 0.40 };
    }
    return null;
  }

  if (archetype === 'sword_crescent') {
    // Sweeping 3D moon-blade energy slash crescent with dark fuller spine & blazing outer cutting edge
    const cx = -0.42;
    const r = Math.hypot(u - cx, v * 0.92);
    const outerR = 1.22;
    const innerR = 0.76 + absV * 0.14;
    if (r <= outerR && r >= innerR && u > -0.48 && absV <= 0.92) {
      const edgeFrac = clamp01((r - innerR) / Math.max(0.08, outerR - innerR));
      return {
        z: 0.25 + Math.sin(edgeFrac * Math.PI) * 0.75,
        nx: (u - cx) * 0.7,
        ny: v * 0.7,
        nz: 0.75,
        matBias: edgeFrac > 0.72 ? 0.36 : (edgeFrac < 0.25 ? -0.28 : 0.04),
        rimBoost: 0.52,
      };
    }
    return null;
  }

  if (archetype === 'dagger_dart' || archetype === 'spear_thrust') {
    const isSpear = archetype === 'spear_thrust';
    // Forged steel broadhead tip + fluted fuller + dark shaft + rear cross-fletching
    if (u >= (isSpear ? 0.05 : -0.10) && u <= 0.98) {
      const start = isSpear ? 0.05 : -0.10;
      const t = (u - start) / (0.98 - start);
      const halfW = (1 - t) * (isSpear ? 0.34 : 0.40);
      if (absV <= halfW) {
        const ridge = 1 - absV / Math.max(0.03, halfW);
        return {
          z: 0.32 + ridge * 0.68,
          nx: 0.25,
          ny: v > 0 ? 0.65 : -0.65,
          nz: 0.72,
          matBias: ridge > 0.75 ? 0.32 : -0.10,
          rimBoost: 0.45,
        };
      }
    }
    // Shaft
    if (u >= -0.92 && u < 0.12 && absV <= 0.10) {
      return { z: 0.52, nx: 0, ny: v * 5, nz: 0.85, matBias: -0.26, rimBoost: 0.15 };
    }
    // Rear swept fletching / winged spear lugs
    if ((u >= -0.92 && u <= -0.44 && absV <= 0.36 * (( -0.44 - u) / 0.48 + 0.25)) ||
        (isSpear && u >= -0.06 && u <= 0.14 && absV <= 0.48)) {
      return { z: 0.46, nx: -0.25, ny: v * 1.4, nz: 0.8, matBias: 0.16, rimBoost: 0.32 };
    }
    return null;
  }

  if (archetype === 'hammer_shockwave') {
    // Heavy 3D forged concussive impact wedge + outer pressure ring
    const du = (u - 0.15) * 1.35;
    const dv = v * 1.05;
    if (du >= -0.52 && du <= 0.85 && Math.abs(dv) <= 0.72 - Math.max(0, du) * 0.45) {
      const z = 0.45 + (1 - Math.abs(dv) / 0.78) * 0.55;
      const stud = Math.abs(du - 0.12) < 0.14 && Math.abs(Math.sin(dv * 7)) > 0.65;
      return { z, nx: du * 0.8, ny: dv * 0.8, nz: 0.78, matBias: stud ? 0.35 : -0.10, rimBoost: 0.36 };
    }
    return null;
  }

  if (archetype === 'holy_lance') {
    // Winged gothic golden cathedral spear
    if (u >= -0.88 && u <= 0.98 && absV <= 0.14 + (u > 0.1 ? (0.98 - u) * 0.24 : 0)) {
      return { z: 0.78, nx: 0.2, ny: v * 2.5, nz: 0.85, matBias: 0.26, rimBoost: 0.55 };
    }
    // Winged cathedral crossguard at u ~ 0.05
    if (u >= -0.22 && u <= 0.26 && absV <= 0.82) {
      const wingT = 1 - absV / 0.82;
      const uMid = 0.04 - absV * 0.24;
      if (Math.abs(u - uMid) <= 0.14 * wingT + 0.05) {
        return { z: 0.65, nx: 0.3, ny: v, nz: 0.8, matBias: 0.18, rimBoost: 0.45 };
      }
    }
    return null;
  }

  // Default / 'arcane_orb' / 'boss_energy_bolt': Faceted 3D crystalline energy core + orbiting astrolabe arc
  const r = Math.hypot((u - 0.06) * 1.28, v * 1.28);
  if (r < 0.64) {
    const z = Math.sqrt(Math.max(0.01, 0.64 * 0.64 - r * r)) * 1.55;
    const facet = Math.sin(u * 10 + phase) * Math.cos(v * 10 - phase);
    return {
      z,
      nx: (u - 0.06) * 1.4,
      ny: v * 1.4,
      nz: z,
      matBias: facet > 0.28 ? 0.28 : -0.12,
      rimBoost: 0.52,
    };
  }
  const haloR = Math.hypot((u - 0.06) * 0.92, v * 1.52);
  if (haloR > 0.70 && haloR < 0.92 && Math.sin(Math.atan2(v, u) * 4 + phase) > -0.35) {
    return { z: 0.42, nx: u, ny: v, nz: 0.75, matBias: 0.20, rimBoost: 0.48 };
  }
  return null;
}

/**
 * Bake a single high-definition 3D-to-ASCII offscreen projectile stamp (LRU cached).
 */
export function getHdAsciiProjectileStamp(archetype, element = 'fire', secondaryElement = null, frameIdx = 0) {
  const f = ((frameIdx % 4) + 4) % 4;
  const elA = HD_ELEMENT_RAMPS[element] ? element : 'physical';
  const elB = secondaryElement && HD_ELEMENT_RAMPS[secondaryElement] && secondaryElement !== elA ? secondaryElement : null;
  const cacheKey = `${archetype}:${elA}:${elB || 'none'}:${f}`;

  if (_HD_STAMP_CACHE.has(cacheKey)) {
    const hit = _HD_STAMP_CACHE.get(cacheKey);
    _HD_STAMP_CACHE.delete(cacheKey);
    _HD_STAMP_CACHE.set(cacheKey, hit);
    return hit;
  }

  const cols = 38;
  const rows = 24;
  const cellW = 2.05;
  const cellH = 2.85;
  const pad = 3;
  const dpr = 2;
  const logicalW = Math.ceil(cols * cellW + pad * 2);
  const logicalH = Math.ceil(rows * cellH + pad * 2);

  const canvas = makeOffscreen(logicalW * dpr, logicalH * dpr);
  if (!canvas) return null;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;

  const rampA = HD_ELEMENT_RAMPS[elA];
  const rampB = elB ? HD_ELEMENT_RAMPS[elB] : null;
  const rampLen = HD_GLYPH_RAMP.length - 1;

  // Classic 3D key light (upper-front-left) + cool rim bounce
  const lx = 0.54;
  const ly = -0.58;
  const lz = 0.61;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.font = `700 ${(cellH * 1.18).toFixed(1)}px "JetBrains Mono", Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let row = 0; row < rows; row++) {
    const v = ((row + 0.5) / rows) * 2 - 1;
    const py = pad + row * cellH;
    for (let col = 0; col < cols; col++) {
      const u = ((col + 0.5) / cols) * 2 - 1;
      const vox = evaluate3DProjectileVoxel(archetype, u, v, f);
      if (!vox) continue;

      const px = pad + col * cellW;
      // Normalize 3D normal vector
      const nLen = Math.hypot(vox.nx, vox.ny, vox.nz) || 1;
      const nx = vox.nx / nLen;
      const ny = vox.ny / nLen;
      const nz = vox.nz / nLen;

      // Diffuse + Phong specular + Fresnel rim lighting
      const diff = Math.max(0, nx * lx + ny * ly + nz * lz);
      const spec = Math.pow(Math.max(0, nz * 0.72 + nx * 0.45 - ny * 0.52), 7) * 0.48;
      const rim = Math.pow(1 - clamp01(nz), 2.0) * (vox.rimBoost || 0.38);

      const shade = clamp01(0.22 + diff * 0.58 + spec + rim * 0.50 + (vox.matBias || 0));

      // Subtle dark obsidian cell shadow backing so sculpted forms stay sharp over every dungeon biome
      const isRimBand = rim > 0.16;
      const colStops = (rampB && isRimBand) ? rampB.stops : rampA.stops;
      const rimBoostedShade = isRimBand ? clamp01(shade + 0.18) : shade;
      const rgb = sampleRamp(colStops, rimBoostedShade);

      // Tight shape-matched neutral obsidian silhouette lock (#04060b) — ZERO colored cell boxes behind glyphs
      ctx.fillStyle = 'rgba(4, 6, 11, 0.90)';
      ctx.fillRect(px - 0.55, py - 0.45, Math.ceil(cellW + 1.1), Math.ceil(cellH + 0.9));

      // Select crisp geometric density glyph (ZERO alphanumeric letters; 100% color lives on the glyph itself)
      const ch = vox.edgeChar || (isRimBand ? '#' : HD_GLYPH_RAMP[Math.max(4, Math.min(rampLen, Math.round((0.20 + rimBoostedShade * 0.78) * rampLen)))]);
      if (typeof ctx.strokeText === 'function') {
        ctx.lineJoin = 'round';
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#04060b';
        ctx.strokeText(ch, px + cellW * 0.5, py + cellH * 0.54);
      }
      ctx.fillStyle = `rgb(${Math.min(255, Math.round(rgb[0] * 1.12 + 8))},${Math.min(255, Math.round(rgb[1] * 1.12 + 8))},${Math.min(255, Math.round(rgb[2] * 1.12 + 8))})`;
      ctx.fillText(ch, px + cellW * 0.5, py + cellH * 0.54);
    }
  }
  ctx.restore();

  if (_HD_STAMP_CACHE.size >= _MAX_HD_STAMPS) {
    const oldest = _HD_STAMP_CACHE.keys().next().value;
    _HD_STAMP_CACHE.delete(oldest);
  }
  const entry = {
    canvas,
    width: logicalW,
    height: logicalH,
    archetype,
    element: elA,
    secondaryElement: elB,
  };
  _HD_STAMP_CACHE.set(cacheKey, entry);
  return entry;
}

/**
 * Pure silhouette metrics for unit tests & Sandbox scale/shape auditing.
 * Measures circularity/asymmetry across a sampled grid (balloon spheres score >0.82 symmetry,
 * turbulent flame tongues score noticeably lower and skew forward).
 */
export function inspectProjectileSilhouette(archetype = 'fireball_meteor', frameIdx = 0, cols = 32, rows = 20) {
  let filled = 0;
  let sumU = 0;
  let sumAbsV = 0;
  let minU = 1, maxU = -1, minV = 1, maxV = -1;
  let topCount = 0, botCount = 0;
  let sootCells = 0, hotCells = 0;
  for (let r = 0; r < rows; r++) {
    const v = ((r + 0.5) / rows) * 2 - 1;
    for (let c = 0; c < cols; c++) {
      const u = ((c + 0.5) / cols) * 2 - 1;
      const vox = evaluate3DProjectileVoxel(archetype, u, v, frameIdx);
      if (!vox) continue;
      filled++;
      sumU += u;
      sumAbsV += Math.abs(v);
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
      if (v < 0) topCount++;
      else botCount++;
      if ((vox.matBias || 0) <= -0.35) sootCells++;
      if ((vox.matBias || 0) >= 0.30) hotCells++;
    }
  }
  const spanU = Math.max(0.01, maxU - minU);
  const spanV = Math.max(0.01, maxV - minV);
  const bboxCells = Math.max(1, filled > 0 ? Math.round((spanU / 2) * cols * (spanV / 2) * rows) : 1);
  return {
    archetype,
    filledCells: filled,
    fillRatio: Number((filled / bboxCells).toFixed(3)),
    aspectRatio: Number((spanU / spanV).toFixed(3)),
    centroidU: filled ? Number((sumU / filled).toFixed(3)) : 0,
    meanAbsV: filled ? Number((sumAbsV / filled).toFixed(3)) : 0,
    verticalAsymmetry: filled ? Number((Math.abs(topCount - botCount) / filled).toFixed(3)) : 0,
    sootCells,
    hotCells,
    isSphericalBalloon: (spanU / spanV) < 1.25 && (filled / bboxCells) > 0.72 && sootCells === 0,
  };
}

/**
 * Semantic resolver mapping boss IDs, effectKinds, attack names, and statuses
 * to visually believable HD-ASCII elements & sculpted 3D archetypes.
 */
export function inferBossElementAndArchetype(pr = {}) {
  const hay = `${pr.effectKind || ''} ${pr.name || ''} ${pr.bossId || ''} ${pr.sourceMobId || ''} ${pr.mobId || ''} ${pr.entityId || ''} ${pr.status || ''} ${pr.element || ''} ${pr.colorHex || ''}`.toLowerCase();
  const atkClass = String(pr.attackClass || '').toUpperCase();
  let element = HD_ELEMENT_RAMPS[String(pr.element || '').toLowerCase()]
    ? String(pr.element).toLowerCase()
    : null;
  let archetype = null;

  if (!element) {
    if (/(frost|blizzard|ice|rime|glacial|chill|snow|hail|freeze|cryst|brine|tidal|whirlpool|water|hydro|leviathan|shark|anchor|sea|mob_wisp|38bdf8|60a5fa|7dd3fc)/.test(hay)) element = 'ice';
    else if (/(storm|thunder|lightning|volt|arc|plasma|spark|tempest|skyfall|shock|conductor|dread|beam|sonic|taiko|chant|note|flute|guzheng|mob_mech|eab308)/.test(hay)) element = 'lightning';
    else if (/(fire|flame|magma|lava|meteor|phoenix|sunburst|sunlance|pyre|ember|burn|lina|solar|pork|cauldron|hearth|f97316|ef4444)/.test(hay)) element = 'fire';
    else if (/(poison|venom|acid|toxin|vespa|hornet|widow|bee|spider|stinger|brood|plague|thorn|briar|vine|bramble|seed|djinn|mob_bee|mob_shambler|4ade80|84cc16)/.test(hay)) element = 'poison';
    else if (/(void|moonhowl|bloodmoon|eclipse|shadow|abyss|starfall|dark|wraith|night|hollow|isoka|bungee|ace|card|pop|mob_ghost|a855f7|c084fc)/.test(hay)) element = 'void';
    else if (/(holy|astral|gatekeeper|gate_|scarab|angel|judgement|radiant|divine|starweaver|sacred|honey|banan|sugar|ribbon|oracle|clock|time|crown|pip|mob_scarab|mob_gold|facc15)/.test(hay)) element = 'holy';
    else if (/(wind|gale|cyclone|ronin|iaijutsu|tornado|shuriken|slash|gust|whip|indie|pitfall|mob_sprinter|2dd4bf)/.test(hay)) element = 'wind';
    else if (/(bomb|barrel|boulder|cannon|rocket|landmine|missile|granite|seismic|quake|hammer|slam|wobble|garg|cleaver|revolver|hook|meat|mob_mr_saturn|mob_tank)/.test(hay)) element = 'bomb';
    else if (/(prism|mirror|rainbow|crystal|sora|librarian|page|tome|quill|seal|mob_mirror)/.test(hay)) element = 'prism';
  }
  if (!element) return null;

  if (element === 'ice') archetype = /(spike|ring|barrier|cage)/.test(hay) ? 'frost_lance' : 'frost_lance';
  else if (element === 'lightning') archetype = /(beam|spear|rail|skyfall|thin|heavy)/.test(hay) ? 'lightning_rail' : 'lightning_rail';
  else if (element === 'fire') archetype = 'fireball_meteor';
  else if (element === 'poison') archetype = /(spray|fan|dart|needle|stinger|shot)/.test(hay) ? 'venom_stinger' : 'venom_stinger';
  else if (element === 'void') archetype = /(beam|howl|starfall|orb|chakram)/.test(hay) ? 'void_wraith_eye' : 'void_wraith_eye';
  else if (element === 'holy') archetype = /(spread|lance|judgement|ray)/.test(hay) ? 'holy_lance' : 'prism_sawblade';
  else if (element === 'wind') archetype = /(crescent|cleave|slash|iaijutsu)/.test(hay) ? 'sword_crescent' : 'wind_needles';
  else if (element === 'bomb') archetype = /(hammer|slam|quake|punch|cleave)/.test(hay) ? 'hammer_shockwave' : 'siege_bomb';
  else if (element === 'prism') archetype = 'prism_sawblade';

  if (atkClass === 'MELEE_SWEEP' && !archetype) archetype = 'sword_crescent';
  if (atkClass === 'MELEE_LUNGE' && !archetype) archetype = 'spear_thrust';
  return { element, archetype: archetype || 'arcane_orb' };
}

/**
 * Resolve exact 3D archetype & dual-element pigment ramps for ANY player projectile,
 * Drop Skill (8 base), Kirby Fusion (36 combos), weapon shot, or procedural enemy/boss projectile.
 */
export function resolveHdProjectileDescriptor(pr) {
  if (!pr) {
    return { archetype: 'arcane_orb', element: 'physical', secondaryElement: null, scale: 1.0 };
  }
  const isEnemy = pr.owner && pr.owner !== 'player';

  // 1. Drop Skills & 36 Kirby Fusions
  if (pr.dropComboKey) {
    const parts = String(pr.dropComboKey).toUpperCase().split('+').filter(Boolean);
    const aInfo = DROP_SKILL_TO_ARCHETYPE[parts[0]] || { archetype: 'fireball_meteor', element: 'fire' };
    const bInfo = parts[1] ? DROP_SKILL_TO_ARCHETYPE[parts[1]] : null;
    const sp = resolveProjectileScaleProfile(aInfo.archetype, pr);
    const r = Number(pr.radius) || 14;
    const targetW = Math.max(sp.minLengthPx, Math.min(sp.maxLengthPx, sp.defaultLengthPx * (0.85 + Math.min(0.32, Math.max(-0.18, (r - 14) / 36)))));
    return {
      archetype: aInfo.archetype,
      element: aInfo.element,
      secondaryElement: bInfo ? bInfo.element : null,
      scaleProfileId: sp.id,
      targetWidthPx: Math.round(targetW),
      targetHeightPx: Math.round(targetW * sp.aspectRatio),
      scale: Number((targetW / 84).toFixed(3)),
    };
  }

  // 2. Boss / EffectKind / Semantic Enemy Lookup (prevents frost_blizzard -> physical arcane_orb!)
  const semantic = inferBossElementAndArchetype(pr);
  if (isEnemy || pr.effectKind || pr.bossId) {
    const el = semantic?.element || (HD_ELEMENT_RAMPS[String(pr.element || '').toLowerCase()] ? String(pr.element).toLowerCase() : (isEnemy ? 'hostile_crimson' : 'physical'));
    const archetype = semantic?.archetype || (pr.kind === 'mob_shot' ? 'dagger_dart' : 'arcane_orb');
    const sp = resolveProjectileScaleProfile(archetype, pr);
    const r = Number(pr.radius) || 13;
    const targetW = Math.max(sp.minLengthPx, Math.min(sp.maxLengthPx, sp.defaultLengthPx * (0.86 + Math.min(0.30, Math.max(-0.18, (r - 13) / 36)))));
    return {
      archetype,
      element: el,
      secondaryElement: (isEnemy && el !== 'hostile_crimson') ? 'hostile_crimson' : null,
      scaleProfileId: sp.id,
      targetWidthPx: Math.round(targetW),
      targetHeightPx: Math.round(targetW * sp.aspectRatio),
      scale: Number((targetW / 84).toFixed(3)),
    };
  }

  // 3. Player Weapons & Unique Item Spells
  const elRaw = String(pr.element || 'physical').toLowerCase();
  const element = HD_ELEMENT_RAMPS[elRaw] ? elRaw : 'physical';
  const weaponType = String(pr.weaponType || '');
  let archetype = WEAPON_TO_ARCHETYPE[weaponType] || null;
  if (!archetype || weaponType === 'Staff' || weaponType === 'Wand') {
    if (element === 'fire') archetype = 'fireball_meteor';
    else if (element === 'ice') archetype = 'frost_lance';
    else if (element === 'lightning') archetype = 'lightning_rail';
    else if (element === 'poison') archetype = 'venom_stinger';
    else if (element === 'void') archetype = 'void_wraith_eye';
    else if (element === 'holy') archetype = 'holy_lance';
    else if (element === 'wind') archetype = 'wind_needles';
    else if (element === 'prism') archetype = 'prism_sawblade';
    else archetype = archetype || 'arcane_orb';
  }
  const sp = resolveProjectileScaleProfile(archetype, pr);
  const r = Number(pr.radius) || 12;
  const targetW = Math.max(sp.minLengthPx, Math.min(sp.maxLengthPx, sp.defaultLengthPx * (0.86 + Math.min(0.28, Math.max(-0.16, (r - 12) / 36)))));
  return {
    archetype,
    element,
    secondaryElement: null,
    scaleProfileId: sp.id,
    targetWidthPx: Math.round(targetW),
    targetHeightPx: Math.round(targetW * sp.aspectRatio),
    scale: Number((targetW / 84).toFixed(3)),
  };
}

/**
 * Draw a sculpted 3D-to-ASCII volumetric projectile + pre-allocated tapered ASCII wake +
 * subtle ground-plane elemental illumination.
 */
export function drawHdAsciiProjectile(ctx, pr, stateTick = 0) {
  if (!ctx || !pr) return false;
  const desc = resolveHdProjectileDescriptor(pr);
  const rampA = HD_ELEMENT_RAMPS[desc.element] || HD_ELEMENT_RAMPS.physical;
  const rampB = desc.secondaryElement ? HD_ELEMENT_RAMPS[desc.secondaryElement] : null;
  const angle = Number.isFinite(pr.angle) ? pr.angle : Math.atan2(pr.vy || 0, pr.vx || 1);
  const life = pr.lifeFrames || stateTick || 0;
  const frameIdx = Math.floor(life / 4) % 4;

  // Record position into pre-allocated 6-slot trail ring buffer (zero GC per frame)
  if (!pr._hdTrailX) {
    pr._hdTrailX = new Float32Array(6);
    pr._hdTrailY = new Float32Array(6);
    pr._hdTrailLen = 0;
    pr._hdTrailHead = 0;
    pr._hdTrailLastTick = -1;
  }
  if (pr._hdTrailLastTick !== stateTick) {
    pr._hdTrailLastTick = stateTick;
    pr._hdTrailHead = (pr._hdTrailHead + 1) % 6;
    pr._hdTrailX[pr._hdTrailHead] = pr.x;
    pr._hdTrailY[pr._hdTrailHead] = pr.y;
    if (pr._hdTrailLen < 6) pr._hdTrailLen++;
  }

  // 1. Subtle elemental ground-plane illumination (Diablo II / PoE2 spell light on flagstones)
  const rad = Math.max(10, Number(pr.radius) || 13);
  ctx.save();
  ctx.fillStyle = rampA.groundGlowRgba;
  ctx.beginPath();
  ctx.ellipse(pr.x, pr.y + rad * 0.92, rad * 1.35, Math.max(4.5, rad * 0.44), 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Tapered directional ASCII glyph wake behind the sculpted 3D projectile
  if (pr._hdTrailLen >= 2) {
    const wakeGlyphs = rampA.wakeGlyphs;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 8px "JetBrains Mono", monospace';
    for (let s = 1; s < pr._hdTrailLen; s++) {
      const idx = (pr._hdTrailHead - s + 6) % 6;
      const tx = pr._hdTrailX[idx];
      const ty = pr._hdTrailY[idx];
      const frac = 1 - s / pr._hdTrailLen;
      const rgb = sampleRamp((rampB && (s & 1) === 1) ? rampB.stops : rampA.stops, 0.32 + frac * 0.52);
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(frac * 0.72).toFixed(2)})`;
      ctx.fillText(wakeGlyphs[Math.min(wakeGlyphs.length - 1, s)], tx, ty);
    }
  }

  // 3. Sculpted 3D-to-ASCII Volumetric Stamp
  const stamp = getHdAsciiProjectileStamp(desc.archetype, desc.element, desc.secondaryElement, frameIdx);
  ctx.translate(pr.x, pr.y);
  ctx.rotate(angle);
  if (Math.cos(angle) < -0.15 && typeof ctx.scale === 'function') ctx.scale(1, -1);

  if (stamp && stamp.canvas) {
    const dw = Number(pr.renderScaleOverride) > 0
      ? stamp.width * Number(pr.renderScaleOverride)
      : (desc.targetWidthPx || (stamp.width * desc.scale));
    const dh = Number(pr.renderScaleOverride) > 0
      ? stamp.height * Number(pr.renderScaleOverride)
      : (desc.targetHeightPx || (stamp.height * desc.scale));
    const isDownscaling = dw < (stamp.canvas.width || stamp.width) || dh < (stamp.canvas.height || stamp.height);
    if ('imageSmoothingEnabled' in ctx) {
      ctx.imageSmoothingEnabled = isDownscaling;
      if (isDownscaling && 'imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    }
    ctx.drawImage(stamp.canvas, Math.round(-dw * 0.5), Math.round(-dh * 0.5), Math.max(1, Math.round(dw)), Math.max(1, Math.round(dh)));
    if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
    ctx.restore();
    return true;
  }

  // Headless Node mock-canvas fallback
  const rgb = rampA.stops[3];
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  ctx.fillText('>>*>>', 0, 0);
  ctx.restore();
  return true;
}

/**
 * Draw scorched ash dissipation, curling ember lift, and cooling soot rim after a fireball hits.
 * Uses flat-alpha stepped geometry (zero per-frame gradient allocations, zero blur filters).
 */
export function drawFireballImpactDissipation(ctx, x, y, progress = 0.5, tick = 0, radius = 26) {
  if (!ctx) return false;
  const p = clamp01(progress);
  const fade = 1 - p;
  if (fade <= 0.02) return false;
  ctx.save();
  // Ground scorched ash ring
  ctx.fillStyle = `rgba(22, 16, 14, ${(fade * 0.42).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, radius * (0.55 + p * 0.72), radius * (0.28 + p * 0.24), 0, 0, Math.PI * 2);
  ctx.fill();
  // Inner cooling ember ring
  ctx.strokeStyle = `rgba(234, 88, 12, ${(fade * 0.68).toFixed(3)})`;
  ctx.lineWidth = Math.max(1, 2.5 * fade);
  ctx.beginPath();
  ctx.ellipse(x, y + 4, radius * (0.38 + p * 0.58), radius * (0.20 + p * 0.18), 0, 0, Math.PI * 2);
  ctx.stroke();
  // Rising curling flame tongues & fading ash flecks
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyphs = ['^', '*', '~', ':', '.'];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + tick * 0.04;
    const dist = radius * (0.22 + p * 0.92) * (0.75 + (i % 3) * 0.14);
    const ex = x + Math.cos(ang) * dist;
    const ey = y + Math.sin(ang) * dist * 0.55 - p * (10 + (i % 3) * 8);
    const isSoot = i >= 5 || p > 0.68;
    ctx.fillStyle = isSoot
      ? `rgba(42, 34, 30, ${(fade * 0.72).toFixed(3)})`
      : (i % 2 === 0 ? `rgba(250, 204, 21, ${(fade * 0.88).toFixed(3)})` : `rgba(234, 88, 12, ${(fade * 0.82).toFixed(3)})`);
    ctx.fillText(glyphs[Math.min(glyphs.length - 1, Math.floor(p * 4) + (i % 2))], ex, ey);
  }
  ctx.restore();
  return true;
}

/**
 * Renders the BEFORE legacy spherical "balloon" fireball (84x74 baseline scale)
 * exclusively for side-by-side Sandbox comparison panels.
 */
export function drawLegacyBalloonFireballPreview(ctx, x, y, widthPx = 84, heightPx = 74) {
  if (!ctx) return false;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(153, 27, 27, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 0, widthPx * 0.48, heightPx * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(234, 88, 12, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 0, widthPx * 0.36, heightPx * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
  ctx.beginPath();
  ctx.ellipse(widthPx * 0.04, -heightPx * 0.04, widthPx * 0.22, heightPx * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '700 8px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 247, 214, 0.9)';
  ctx.fillText('@@@###@@@', 0, -4);
  ctx.fillText('###OOO###', 0, 5);
  ctx.restore();
  return true;
}

/**
 * Believable elemental post-telegraph AoE burst & dissipation renderer
 * (Blizzard falling crystal hail, Lightning forked sky-bolts, Magma embers, Venom pools, Void shards).
 * Zero canvas filters, zero blur halos — crisp 38-deg foreshortened geometry + ASCII lettering.
 */
export function drawElementalAoEDissipation(ctx, x, y, element = 'fire', progress = 0.5, tick = 0, radius = 34) {
  if (!ctx) return false;
  const el = HD_ELEMENT_RAMPS[element] ? element : 'fire';
  if (el === 'fire') return drawFireballImpactDissipation(ctx, x, y, progress, tick, radius);
  const ramp = HD_ELEMENT_RAMPS[el];
  const p = clamp01(progress);
  const fade = 1 - p;
  if (fade <= 0.02) return false;
  const [s0, s1, s2, s3, s4] = ramp.stops;
  ctx.save();

  // Chromatic 38-deg ground frost/scorch/crack skirt
  ctx.fillStyle = `rgba(${s0[0]},${s0[1]},${s0[2]},${(fade * 0.44).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, radius * (0.58 + p * 0.62), radius * (0.30 + p * 0.24), 0, 0, Math.PI * 2);
  ctx.fill();

  // Expanding danger-to-impact shock ring
  ctx.strokeStyle = `rgba(${s2[0]},${s2[1]},${s2[2]},${(fade * 0.85).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.2, 2.8 * fade);
  ctx.beginPath();
  ctx.ellipse(x, y + 4, radius * (0.28 + p * 0.78), radius * (0.16 + p * 0.44), 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 10px "JetBrains Mono", monospace';

  if (el === 'ice') {
    // Blizzard / Frost: angled driving sleet shards & crystalline diamond burst
    const iceGlyphs = ['<>', '*', '+', '/', '\\', ':'];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + tick * 0.09 + p * 1.4;
      const dist = radius * (0.18 + ((i * 37) % 10) * 0.085) * (0.7 + p * 0.6);
      const ex = x + Math.cos(ang) * dist - p * 10;
      const ey = y + Math.sin(ang) * dist * 0.56 - (1 - p) * (18 + (i % 4) * 11);
      const col = i % 3 === 0 ? s4 : (i % 2 === 0 ? s3 : s2);
      ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(fade * 0.94).toFixed(3)})`;
      ctx.fillText(iceGlyphs[i % iceGlyphs.length], ex, ey);
    }
    ctx.strokeStyle = `rgba(${s3[0]},${s3[1]},${s3[2]},${(fade * 0.78).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 5; k++) {
      const sx = x + (k - 2) * (radius * 0.28) + Math.sin(tick * 0.3 + k) * 5;
      const sy = y + ((k % 2) * 8 - 4) - (1 - p) * 26;
      ctx.beginPath();
      ctx.moveTo(sx + 5, sy - 14);
      ctx.lineTo(sx - 2, sy);
      ctx.stroke();
    }
  } else if (el === 'lightning') {
    // Storm / Lightning: sharp forked zigzag arcs slamming down + crackle sparks
    ctx.strokeStyle = `rgba(${s4[0]},${s4[1]},${s4[2]},${(fade * 0.96).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.2, 3.0 * fade);
    for (let b = 0; b < 3; b++) {
      const bx = x + (b - 1) * (radius * 0.34);
      ctx.beginPath();
      ctx.moveTo(bx + Math.sin(tick + b) * 6, y - radius * 1.45);
      ctx.lineTo(bx - 9, y - radius * 0.85);
      ctx.lineTo(bx + 10, y - radius * 0.38);
      ctx.lineTo(bx, y + 3);
      ctx.stroke();
    }
    const zGlyphs = ['/', '\\', '*', '+', ':'];
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + tick * 0.22;
      const dist = radius * (0.24 + p * 0.88);
      const col = i % 2 === 0 ? s4 : s2;
      ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(fade * 0.92).toFixed(3)})`;
      ctx.fillText(zGlyphs[i % zGlyphs.length], x + Math.cos(ang) * dist, y + Math.sin(ang) * dist * 0.56);
    }
  } else {
    // Poison / Void / Holy / Wind / Bomb themed ASCII burst
    const gList = ramp.wakeGlyphs;
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + tick * 0.06;
      const dist = radius * (0.22 + p * 0.90) * (0.78 + (i % 3) * 0.14);
      const ex = x + Math.cos(ang) * dist;
      const ey = y + Math.sin(ang) * dist * 0.54 - p * (8 + (i % 3) * 7);
      const col = i % 3 === 0 ? s4 : (i % 2 === 0 ? s3 : s1);
      ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(fade * 0.90).toFixed(3)})`;
      ctx.fillText(gList[i % gList.length], ex, ey);
    }
  }
  ctx.restore();
  return true;
}

// Sculpted multi-line painterly ASCII mob silhouettes (replaces generic `{#}` box & bare `=(#)>` text)
const MOB_ASCII_SILHOUETTES = Object.freeze({
  shambler: { element: 'poison', rows: ['  (o.o)  ', ' /|###|\\ ', '  / \\\\   ', '  |  |   '], altRows: ['  (o.o)  ', ' /|###|\\ ', '   // \\  ', '  |  |   '] },
  sprinter: { element: 'hostile_crimson', rows: ['  /<@>\\  ', ' /#|#|#\\ ', '   / \\>  '], altRows: ['  /<@>\\  ', ' \\#|#|#/ ', '  </ \\   '] },
  tank:     { element: 'physical', rows: [' [=[=]=] ', ' /####|\\ ', ' |####|| ', ' [|][|]  '], altRows: [' [=[=]=] ', ' /####|\\ ', ' |####|| ', '  [|][|] '] },
  mech:     { element: 'lightning', rows: ['  [+o+]  ', ' /|[#]|\\ ', '  |=#=|  ', '  _| |_  '], altRows: ['  [+o+]  ', ' \\|[#]|/ ', '  |=#=|  ', '  _| |_  '] },
  ghost:    { element: 'void', rows: ['  .oOo.  ', ' /@ * @\\ ', ' ( ~~~ ) ', '  ^ ^ ^  '], altRows: ['  .oOo.  ', ' /@ + @\\ ', ' ( ~~~ ) ', '   ^ ^   '] },
  pig:      { element: 'fire', rows: ['  ^---^  ', ' (o@@o ) ', ' /####\\~ ', '  |  |   '], altRows: ['  ^---^  ', ' ( o@@o) ', ' ~\\####\\ ', '   |  |  '] },
  pig_elite:{ element: 'holy', rows: ['  \\^^^/  ', ' (o@@o ) ', ' [####]~ ', '  || ||  '], altRows: ['  /^^^\\  ', ' ( o@@o) ', ' ~[####] ', '  || ||  '] },
  gold_mob: { element: 'holy', rows: ['  <***>  ', '  {$$$}  ', '  /| |\\  ', '  /   \\  '], altRows: ['  <+++>  ', '  {$$$}  ', '  \\| |/  ', '  /   \\  '] },
  mr_saturn:{ element: 'bomb', rows: ['   _|_   ', '  (o_o)  ', '  >=#=<  ', '   \\_/   '], altRows: ['   /_\\   ', '  (o_o)  ', '  >=#=<  ', '   \\_/   '] },
  bee:      { element: 'holy', rows: ['  \\|/    ', ' =(###)> ', '  /|\\    '], altRows: ['  ~ ~    ', ' =(#*#)> ', '  ~ ~    '] },
  scarab:   { element: 'holy', rows: ['  \\<+>/  ', ' /#####\\ ', ' <|=#=|> ', '  /   \\  '], altRows: ['  /<+>\\  ', ' /#####\\ ', ' <|=#=|> ', '  \\   /  '] },
  wisp:     { element: 'ice', rows: ['   <>    ', '  (<*>)  ', '   \\:/   '], altRows: ['   /\\    ', '  (<+>)  ', '   :*:   '] },
  mirror:   { element: 'prism', rows: ['  /<|>\\  ', '  |[+]|  ', '  \\<|>/  '], altRows: ['  /<|>\\  ', '  |[*]|  ', '  \\<|>/  '] },
});

/**
 * Draw a distinct, shaded, hue-shifted multi-line ASCII silhouette for ANY mob type
 * whenever its pre-baked RLE bitmap isn't loaded yet (zero `{#}` boxes or bare `=(#)>` text).
 */
export function drawSculptedMobAsciiFallback(ctx, mob, x, sy, tick = 0, hitFlash = false) {
  if (!ctx || !mob) return false;
  const rawId = String(mob.entityId || mob.mobId || mob.id || 'shambler').toLowerCase().replace(/^mob_/, '');
  const key = MOB_ASCII_SILHOUETTES[rawId]
    ? rawId
    : (mob.isGoldGoblin ? 'gold_mob'
      : (mob.isSwattableMinion ? 'bee'
        : (mob.archetype === 'caster' ? 'ghost' : (mob.archetype === 'brute' ? 'tank' : 'shambler'))));
  const spec = MOB_ASCII_SILHOUETTES[key];
  const ramp = HD_ELEMENT_RAMPS[spec.element] || HD_ELEMENT_RAMPS.physical;
  const [s0, s1, s2, s3, s4] = ramp.stops;
  const alt = (Math.floor((tick || 0) / 14) & 1) === 1;
  const rows = alt ? spec.altRows : spec.rows;
  const hover = (key === 'ghost' || key === 'wisp' || key === 'bee' || key === 'mirror') ? Math.sin((tick || 0) * 0.14) * 3.5 : Math.abs(Math.sin((tick || 0) * 0.12)) * -1.8;

  ctx.save();
  // Chromatic grounded contact shadow (darker tint of material hue, never flat pure black)
  ctx.fillStyle = `rgba(${Math.round(s0[0] * 0.7)},${Math.round(s0[1] * 0.7)},${Math.round(s0[2] * 0.7)},0.48)`;
  ctx.beginPath();
  ctx.ellipse(x, sy + 2, key === 'tank' || key === 'pig_elite' ? 16 : 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rowStep = 10.5;
  const baseTop = sy - rows.length * rowStep * 0.88 + hover;
  for (let ri = 0; ri < rows.length; ri++) {
    const col = hitFlash ? [255, 252, 232] : (ri === 0 ? s4 : (ri === 1 ? s3 : (ri === 2 ? s2 : s1)));
    ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
    ctx.fillText(rows[ri], x, baseTop + ri * rowStep);
  }
  ctx.restore();
  return true;
}

export function clearHdAsciiVfxCache() {
  _HD_STAMP_CACHE.clear();
}
