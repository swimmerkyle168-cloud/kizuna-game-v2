/**
 * @module sanctuary_flora_and_terrain
 * @ownership Layer 2 (Shared) — Procedural Botanical Geometry, Soil, Boulders & Texture Cache.
 * @inputs Material presets, geometric seeds, terrain parameters.
 * @outputs Three.js branching trees, alpha-cutout leaf clusters, loamy mounds, boulders, cached CanvasTextures.
 * @invariants
 *   - Zero external asset dependencies (zero network 404s); procedural textures live in `_texCache`.
 *   - GPU cleanup MUST invoke `disposeFloraTexCache()` alongside `disposeThreeWorldScenes()` to avoid leaks.
 *   - DO NOT introduce Canvas2D blur/filter stalls in procedural CanvasTexture builders.
 */

import * as THREE from 'three';
import { tagAsciiMaterialFamily } from './webgl_ascii_shader.mjs';

function sHash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function makeCanvas(w = 256, h = 256) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { isColor = true, repeatX = 1, repeatY = 1, wrap = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

const _texCache = new Map();

export function createOrganicSoilTexture(seed = 1, { repeatX = 2, repeatY = 2 } = {}) {
  const key = `soil:${seed}:${repeatX}:${repeatY}`;
  if (_texCache.has(key)) return _texCache.get(key);
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#312319';
  ctx.fillRect(0, 0, 256, 256);

  // Crumbly loamy humus patches & damp dark soil troughs
  for (let i = 0; i < 420; i++) {
    const x = sHash(i * 1.7 + seed) * 256;
    const y = sHash(i * 2.9 + seed * 3.1) * 256;
    const r = 3 + sHash(i * 4.3 + seed) * 14;
    const v = sHash(i * 6.1 + seed);
    ctx.fillStyle = v > 0.72 ? '#4d3827' : (v > 0.35 ? '#3a291c' : '#211710');
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.55 + sHash(i * 5.2) * 0.45), sHash(i) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine grit, river pebbles, bark flecks & subtle olive moss specks
  for (let i = 0; i < 240; i++) {
    const x = sHash(i * 7.3 + seed * 2) * 256;
    const y = sHash(i * 8.1 + seed * 5) * 256;
    const r = 1 + sHash(i * 9.7 + seed) * 3.6;
    const t = sHash(i * 11.3 + seed);
    if (t > 0.86) ctx.fillStyle = '#47663a';      // moss fleck
    else if (t > 0.68) ctx.fillStyle = '#756858'; // small stone pebble
    else if (t > 0.56) ctx.fillStyle = '#8b5e3c'; // twig/mulch chip
    else ctx.fillStyle = '#1d140e';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Occasional fallen blossom petal / dry ginkgo leaf fleck
  for (let i = 0; i < 22; i++) {
    const x = sHash(i * 13.7 + seed * 9) * 256;
    const y = sHash(i * 15.1 + seed * 4) * 256;
    ctx.fillStyle = i % 3 === 0 ? '#d89ab0' : (i % 3 === 1 ? '#b88f3b' : '#6c4d2e');
    ctx.beginPath();
    ctx.ellipse(x, y, 4.2, 2.0, sHash(i * 3.7) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = finalizeTexture(c, { isColor: true, repeatX, repeatY, wrap: true });
  _texCache.set(key, tex);
  return tex;
}

export function createFissuredBarkTexture(variant = 'cedar', seed = 1) {
  const key = `bark:${variant}:${seed}`;
  if (_texCache.has(key)) return _texCache.get(key);
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const palettes = {
    cedar: ['#4f3322', '#6a452d', '#2b1a10', '#81593c'],
    walnut: ['#38261c', '#4f3628', '#1e130d', '#634634'],
    pine: ['#583524', '#7a472e', '#2d1a11', '#915c3f'],
    ebony: ['#292220', '#3d332f', '#151110', '#50433d'],
    driftwood: ['#6b6156', '#8a7e70', '#413a33', '#a39788'],
  };
  const pal = palettes[variant] || palettes.cedar;
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, 256, 256);

  // Deep vertical bark fissures & scaly ridges
  for (let i = 0; i < 64; i++) {
    const x = sHash(i * 3.1 + seed) * 256;
    const w = 3 + sHash(i * 4.7 + seed) * 11;
    ctx.fillStyle = i % 3 === 0 ? pal[1] : (i % 3 === 1 ? pal[2] : pal[3]);
    ctx.fillRect(x, 0, w, 256);
  }
  for (let i = 0; i < 120; i++) {
    const x = sHash(i * 5.9 + seed * 2) * 256;
    const y = sHash(i * 7.1 + seed) * 256;
    ctx.strokeStyle = i % 4 === 0 ? '#4d6a3e' : pal[2];
    ctx.lineWidth = 1.5 + sHash(i * 2.3) * 3.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (sHash(i) - 0.5) * 10, y + 20, x + (sHash(i * 1.9) - 0.5) * 8, y + 48);
    ctx.stroke();
  }
  const tex = finalizeTexture(c, { isColor: true, repeatX: 1, repeatY: 2, wrap: true });
  _texCache.set(key, tex);
  return tex;
}

export function createMossyRockTexture(seed = 1, mossAmount = 0.45) {
  const key = `rock:${seed}:${mossAmount}`;
  if (_texCache.has(key)) return _texCache.get(key);
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5e6468';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal sedimentary rock strata & weathering bands
  for (let y = 0; y < 256; y += 6) {
    const n = sHash(y * 0.4 + seed);
    ctx.fillStyle = n > 0.65 ? '#7c8282' : (n > 0.35 ? '#585f63' : '#3d4349');
    ctx.fillRect(0, y, 256, 5 + Math.floor(n * 6));
  }
  // Fractures & angular facet chips
  for (let i = 0; i < 48; i++) {
    const x = sHash(i * 2.7 + seed) * 256;
    const y = sHash(i * 4.1 + seed) * 256;
    ctx.strokeStyle = i % 3 === 0 ? '#2b3036' : '#8d928f';
    ctx.lineWidth = 1.2 + sHash(i) * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (sHash(i * 3.3) - 0.5) * 65, y + (sHash(i * 5.7) - 0.5) * 22);
    ctx.stroke();
  }
  // Velvety forest moss & pale lichen creeping over horizontal ledges
  const mossCount = Math.round(90 * mossAmount);
  for (let i = 0; i < mossCount; i++) {
    const x = sHash(i * 8.3 + seed * 3) * 256;
    const y = sHash(i * 9.1 + seed * 2) * 256 * 0.72;
    const r = 6 + sHash(i * 6.7) * 18;
    ctx.fillStyle = i % 4 === 0 ? '#658555' : (i % 3 === 0 ? '#3f6a3c' : '#2e522e');
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.48, (sHash(i) - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = finalizeTexture(c, { isColor: true, repeatX: 2, repeatY: 2, wrap: true });
  _texCache.set(key, tex);
  return tex;
}

/**
 * Generates crisp alpha-cutout botanical leaf-spray twig cards (256x256).
 * Airy internal negative space lets real moonlight filter between leaves & twigs!
 */
export function createBotanicalLeafSprayTexture(species = 'sakura', seed = 1) {
  const key = `leafspray:${species}:${seed}`;
  if (_texCache.has(key)) return _texCache.get(key);
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const drawTwig = (x0, y0, x1, y1, w, col = '#4a3222') => {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5 + (sHash(x0 + y1) - 0.5) * 14, (y0 + y1) * 0.5 - 6, x1, y1);
    ctx.stroke();
  };

  if (species === 'ginkgo') {
    // Delicate forked stem + unmistakable fan-shaped golden/sage ginkgo leaves
    drawTwig(128, 240, 128, 52, 5, '#593d28');
    drawTwig(128, 185, 62, 118, 3.5, '#593d28');
    drawTwig(128, 165, 198, 108, 3.5, '#593d28');
    drawTwig(128, 120, 82, 56, 2.5, '#593d28');
    drawTwig(128, 115, 178, 54, 2.5, '#593d28');

    const fanPts = [
      [128, 52, -1.57, 40], [82, 58, -2.1, 36], [178, 56, -1.05, 36],
      [62, 118, -2.4, 38], [198, 108, -0.75, 38], [102, 142, -2.0, 34],
      [158, 136, -1.1, 34], [78, 178, -2.5, 32], [182, 170, -0.65, 32],
      [128, 96, -1.55, 34], [116, 192, -2.2, 28], [148, 186, -0.95, 28],
    ];
    for (let i = 0; i < fanPts.length; i++) {
      const [fx, fy, ang, sz] = fanPts[i];
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(ang + Math.PI * 0.5);
      const v = sHash(i * 3.1 + seed);
      ctx.fillStyle = v > 0.65 ? '#f5cb54' : (v > 0.30 ? '#daa940' : '#94bd62');
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-sz * 0.9, -sz * 0.2, -sz * 0.85, -sz * 1.05, -3, -sz * 0.85);
      ctx.lineTo(0, -sz * 0.56);
      ctx.lineTo(3, -sz * 0.85);
      ctx.bezierCurveTo(sz * 0.85, -sz * 1.05, sz * 0.9, -sz * 0.2, 0, 4);
      ctx.fill();
      ctx.strokeStyle = '#73571a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 2); ctx.lineTo(-sz * 0.3, -sz * 0.65);
      ctx.moveTo(0, 2); ctx.lineTo(sz * 0.3, -sz * 0.65);
      ctx.stroke();
      ctx.restore();
    }
  } else if (species === 'pine') {
    // Radiating clusters of crisp curved Xianxia mountain-pine needles along red-bark twigs
    drawTwig(128, 240, 128, 72, 5.5, '#683a26');
    drawTwig(128, 182, 58, 122, 3.8, '#683a26');
    drawTwig(128, 168, 198, 118, 3.8, '#683a26');
    const hubs = [
      [128, 86, 46], [62, 124, 42], [194, 122, 42], [102, 132, 38],
      [156, 136, 38], [86, 86, 36], [170, 88, 36], [128, 178, 38],
      [74, 170, 32], [182, 168, 32],
    ];
    for (let hi = 0; hi < hubs.length; hi++) {
      const [hx, hy, len] = hubs[hi];
      const count = 24;
      for (let ni = 0; ni < count; ni++) {
        const ang = -Math.PI * 0.95 + (ni / (count - 1)) * Math.PI * 0.90 + (sHash(hi * 17 + ni + seed) - 0.5) * 0.35;
        const nl = len * (0.65 + sHash(hi * 11 + ni * 3) * 0.45);
        const shade = sHash(hi * 7 + ni * 5 + seed);
        ctx.strokeStyle = shade > 0.68 ? '#72bd83' : (shade > 0.32 ? '#448c5f' : '#2a6644');
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hx, hy + 8);
        ctx.quadraticCurveTo(hx + Math.cos(ang) * nl * 0.5, hy + Math.sin(ang) * nl * 0.62, hx + Math.cos(ang) * nl, hy + Math.sin(ang) * nl);
        ctx.stroke();
      }
    }
  } else if (species === 'cypress') {
    // Feathered upward scale-leaf cypress foliage sprays
    drawTwig(128, 244, 128, 42, 4.5, '#3b291e');
    for (let i = 0; i < 38; i++) {
      const t = i / 37;
      const baseY = 228 - t * 182;
      const side = (i % 2 === 0 ? -1 : 1);
      const spread = (1.0 - t * 0.52) * 78;
      const tipX = 128 + side * (16 + sHash(i * 4.3 + seed) * spread);
      const tipY = baseY - 22 - sHash(i * 2.1) * 28;
      const v = sHash(i * 6.7 + seed);
      ctx.strokeStyle = v > 0.62 ? '#4d8c5d' : (v > 0.28 ? '#2b6142' : '#1b422d');
      ctx.lineWidth = 7.5 - t * 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(128, baseY);
      ctx.quadraticCurveTo(128 + side * spread * 0.45, baseY - 6, tipX, tipY);
      ctx.stroke();
      // Tiny feather sub-sprigs
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo((128 + tipX) * 0.5, (baseY + tipY) * 0.5);
      ctx.lineTo(tipX + side * 12, tipY - 10);
      ctx.stroke();
    }
  } else if (species === 'fern') {
    // Arching woodland pinnate fern frond
    ctx.strokeStyle = '#3d6e38';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 250);
    ctx.quadraticCurveTo(124, 130, 128, 16);
    ctx.stroke();
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      const y = 232 - t * 204;
      const len = Math.sin(Math.pow(1 - t, 0.7) * Math.PI * 0.85) * 92 + 12;
      for (const sgn of [-1, 1]) {
        ctx.fillStyle = i % 2 === 0 ? '#4e944b' : '#326c37';
        ctx.beginPath();
        ctx.moveTo(128, y);
        ctx.quadraticCurveTo(128 + sgn * len * 0.5, y - 14, 128 + sgn * len, y - 6);
        ctx.quadraticCurveTo(128 + sgn * len * 0.5, y + 6, 128, y + 5);
        ctx.fill();
      }
    }
  } else if (species === 'ivy') {
    // Trailing heart-leaf vine
    ctx.strokeStyle = '#384c2b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(128, 4);
    ctx.bezierCurveTo(96, 80, 160, 150, 122, 248);
    ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const sx = 128 + Math.sin(t * Math.PI * 2) * 26;
      const sy = 16 + t * 224;
      const sgn = i % 2 === 0 ? -1 : 1;
      ctx.save();
      ctx.translate(sx + sgn * 18, sy);
      ctx.rotate(sgn * 0.7);
      ctx.fillStyle = i % 3 === 0 ? '#5fa35b' : '#326939';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // 'sakura' / flowering sanctuary twig: arching brown branchlet + serrated emerald leaves + 5-petal blush/ivory blossoms!
    drawTwig(128, 242, 118, 48, 5, '#4c3224');
    drawTwig(124, 186, 52, 114, 3.6, '#4c3224');
    drawTwig(122, 162, 206, 102, 3.4, '#4c3224');
    drawTwig(120, 114, 68, 56, 2.5, '#4c3224');
    drawTwig(120, 108, 182, 52, 2.5, '#4c3224');

    const leaves = [
      [88, 198, -2.3, 28], [164, 192, -0.8, 26], [58, 142, -2.6, 26],
      [196, 134, -0.5, 26], [84, 128, -2.1, 28], [166, 122, -1.0, 28],
      [112, 86, -1.9, 25], [150, 82, -1.2, 25], [70, 74, -2.3, 24],
      [182, 72, -0.9, 24], [122, 152, -1.6, 26], [142, 166, -1.2, 24],
      [100, 164, -2.0, 24], [120, 48, -1.55, 24],
    ];
    for (let i = 0; i < leaves.length; i++) {
      const [lx, ly, ang, sz] = leaves[i];
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      const v = sHash(i * 4.1 + seed);
      ctx.fillStyle = v > 0.62 ? '#78c972' : (v > 0.25 ? '#4c985c' : '#316e42');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sz * 0.45, -sz * 0.42, sz, 0);
      ctx.quadraticCurveTo(sz * 0.45, sz * 0.42, 0, 0);
      ctx.fill();
      ctx.strokeStyle = '#7ed175';
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(sz * 0.85, 0); ctx.stroke();
      ctx.restore();
    }
    // Delicate 5-petal sakura blossoms sprinkled organically across outer tips
    const blooms = [
      [56, 108, 16], [198, 96, 15], [76, 56, 14], [176, 54, 15],
      [122, 62, 17], [144, 118, 13], [98, 112, 12],
    ];
    for (let bi = 0; bi < blooms.length; bi++) {
      const [bx, by, br] = blooms[bi];
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + bi * 0.4;
        ctx.fillStyle = (bi + p) % 3 === 0 ? '#fff0f5' : '#f9b3ca';
        ctx.beginPath();
        ctx.ellipse(bx + Math.cos(pa) * br * 0.55, by + Math.sin(pa) * br * 0.55, br * 0.48, br * 0.34, pa, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f5cb5c';
      ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  const tex = finalizeTexture(c, { isColor: true, wrap: false });
  _texCache.set(key, tex);
  return tex;
}

/**
 * Tapered curved tube along a CatmullRomCurve3 — gives genuine organic narrowing trunks & branches!
 */
export function createTaperedTubeGeometry(curve, tubularSegs = 8, rStart = 0.2, rEnd = 0.04, radialSegs = 6) {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, p);
    const r = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      n.x = cos * N.x + sin * B.x;
      n.y = cos * N.y + sin * B.y;
      n.z = cos * N.z + sin * B.z;
      n.normalize();
      positions.push(p.x + r * n.x, p.y + r * n.y, p.z + r * n.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(j / radialSegs, t);
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Hand-sculpted stratified boulder geometry (NO raw smooth Dodecahedron balls!).
 */
export function createDisplacedRockGeometry(radius = 0.8, detail = 2, seed = 1, strataAmp = 0.24, flatTop = 0.35) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const n1 = Math.sin(x * 2.8 + seed * 1.7) * Math.cos(z * 2.5 - seed * 0.9);
    const n2 = Math.sin(y * 5.2 + seed * 2.3) * 0.45;
    const n3 = Math.cos((x + z) * 4.4 + y * 3.1 + seed * 4.1) * 0.35;
    const disp = 1.0 + (n1 * 0.22 + n2 * strataAmp + n3 * 0.16);
    x *= disp * (1.0 + (y < 0 ? 0.18 : 0.0));
    z *= disp * (1.0 + (y < 0 ? 0.14 : 0.0));
    y *= disp * (y > radius * 0.35 ? (1.0 - flatTop * 0.45) : 0.78);
    // Horizontal rock ledge stepping
    const shelf = Math.round(y * 3.2) / 3.2;
    y = THREE.MathUtils.lerp(y, shelf, strataAmp * 0.35);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeSprayMaterial(species, seed = 1, tintHex = 0xffffff) {
  const map = createBotanicalLeafSprayTexture(species, seed);
  return tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({
    map,
    color: tintHex,
    alphaTest: 0.40,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.0,
  }), 'VEGETATION');
}

function addCrossedLeafCards(grp, cardGeo, mat, x, y, z, scale, rotY, tilt, count = 2) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(cardGeo, mat);
    m.position.set(x, y, z);
    m.scale.setScalar(scale * (i === 0 ? 1.0 : 0.92));
    m.rotation.set(tilt * (i % 2 === 0 ? 1 : -0.65), rotY + (i * Math.PI) / count, (i === 0 ? 0.18 : -0.18));
    m.castShadow = true;
    m.receiveShadow = true;
    grp.add(m);
  }
}

function addFlaredRoots(grp, trunkMat, baseR, seed) {
  for (let ri = 0; ri < 5; ri++) {
    const ang = (ri / 5) * Math.PI * 2 + seed * 0.7;
    const len = baseR * (2.6 + sHash(ri * 3.1 + seed) * 1.4);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * baseR * 0.35, 0.52, Math.sin(ang) * baseR * 0.35),
      new THREE.Vector3(Math.cos(ang) * len * 0.58, 0.18, Math.sin(ang) * len * 0.58),
      new THREE.Vector3(Math.cos(ang + 0.18) * len, -0.06, Math.sin(ang + 0.18) * len),
    ]);
    const rMesh = new THREE.Mesh(createTaperedTubeGeometry(curve, 5, baseR * 0.48, 0.028, 5), trunkMat);
    rMesh.castShadow = true;
    rMesh.receiveShadow = true;
    grp.add(rMesh);
  }
}

export function buildBranchingFloweringTree(trunkMat, seed = 1) {
  const grp = new THREE.Group();
  grp.name = 'TREE_BRANCHING_SAKURA';
  const hS = 0.92 + (seed % 3) * 0.08;
  const leanX = Math.sin(seed * 1.9) * 0.28;
  addFlaredRoots(grp, trunkMat, 0.22, seed);

  const trunkPts = [
    new THREE.Vector3(0, -0.04, 0),
    new THREE.Vector3(leanX * 0.4, 1.05 * hS, 0.10),
    new THREE.Vector3(leanX * 0.95, 2.15 * hS, -0.04),
    new THREE.Vector3(leanX * 1.25, 3.05 * hS, 0.05),
  ];
  const trunk = new THREE.Mesh(createTaperedTubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 10, 0.22, 0.06, 7), trunkMat);
  trunk.castShadow = true; trunk.receiveShadow = true;
  grp.add(trunk);

  const matMain = makeSprayMaterial('sakura', 1, 0xffffff);
  const matDeep = makeSprayMaterial('sakura', 2, 0xbfd4c8);
  const cardGeo = new THREE.PlaneGeometry(1.48, 1.48);

  const boughs = [
    { start: [leanX * 0.72, 1.85 * hS, 0.04], mid: [leanX - 0.65, 2.35 * hS, 0.28], end: [leanX - 1.38, 2.68 * hS, 0.42], r0: 0.105 },
    { start: [leanX * 0.85, 2.05 * hS, -0.02], mid: [leanX + 0.68, 2.55 * hS, -0.22], end: [leanX + 1.36, 2.86 * hS, -0.34], r0: 0.098 },
    { start: [leanX * 1.02, 2.48 * hS, 0.02], mid: [leanX - 0.26, 3.12 * hS, -0.46], end: [leanX - 0.48, 3.66 * hS, -0.78], r0: 0.088 },
    { start: [leanX * 1.10, 2.65 * hS, 0.04], mid: [leanX + 0.36, 3.28 * hS, 0.38], end: [leanX + 0.72, 3.74 * hS, 0.56], r0: 0.078 },
  ];
  for (let bi = 0; bi < boughs.length; bi++) {
    const b = boughs[bi];
    const bc = new THREE.CatmullRomCurve3([new THREE.Vector3(...b.start), new THREE.Vector3(...b.mid), new THREE.Vector3(...b.end)]);
    const bm = new THREE.Mesh(createTaperedTubeGeometry(bc, 6, b.r0, 0.022, 5), trunkMat);
    bm.castShadow = true; grp.add(bm);

    // Secondary twigs & airy leaf-spray clusters anchored right on branch tips!
    for (let si = 0; si < 3; si++) {
      const t = 0.48 + si * 0.26;
      const pt = bc.getPointAt(t);
      const ang = seed + bi * 1.7 + si * 2.1;
      const tx = pt.x + Math.cos(ang) * 0.54;
      const ty = pt.y + 0.24 + (si % 2) * 0.16;
      const tz = pt.z + Math.sin(ang) * 0.42;
      const twigCurve = new THREE.CatmullRomCurve3([pt, new THREE.Vector3((pt.x + tx) * 0.5, (pt.y + ty) * 0.5 + 0.08, (pt.z + tz) * 0.5), new THREE.Vector3(tx, ty, tz)]);
      grp.add(new THREE.Mesh(createTaperedTubeGeometry(twigCurve, 4, 0.036, 0.012, 4), trunkMat));
      addCrossedLeafCards(grp, cardGeo, si === 0 ? matDeep : matMain, tx, ty + 0.10, tz, 1.04 + (si % 2) * 0.24, ang, 0.52, 2);
      addCrossedLeafCards(grp, cardGeo, matMain, pt.x, pt.y + 0.22, pt.z, 0.90, ang + 1.2, 0.44, 2);
    }
  }
  // Crown apex sprays
  addCrossedLeafCards(grp, cardGeo, matMain, leanX * 1.15, 3.85 * hS, 0.02, 1.22, seed, 0.48, 3);
  return grp;
}

export function buildBranchingGinkgoTree(trunkMat, seed = 1) {
  const grp = new THREE.Group();
  grp.name = 'TREE_BRANCHING_GINKGO';
  const hS = 0.95 + (seed % 3) * 0.07;
  addFlaredRoots(grp, trunkMat, 0.20, seed + 2);

  const trunkPts = [
    new THREE.Vector3(0, -0.04, 0),
    new THREE.Vector3(Math.sin(seed) * 0.14, 1.25 * hS, 0.04),
    new THREE.Vector3(Math.sin(seed) * 0.06, 2.55 * hS, -0.05),
    new THREE.Vector3(0.04, 3.65 * hS, 0.02),
  ];
  const trunk = new THREE.Mesh(createTaperedTubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 10, 0.20, 0.055, 7), trunkMat);
  trunk.castShadow = true; trunk.receiveShadow = true;
  grp.add(trunk);

  const matGold = makeSprayMaterial('ginkgo', 1, 0xffe4a0);
  const matSage = makeSprayMaterial('ginkgo', 2, 0xcad69e);
  const cardGeo = new THREE.PlaneGeometry(1.42, 1.42);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + seed * 0.8;
    const baseH = (1.85 + i * 0.28) * hS;
    const spread = 0.86 + (1 - i / 6) * 0.48;
    const tip = new THREE.Vector3(Math.cos(ang) * spread, baseH + 0.65, Math.sin(ang) * spread * 0.85);
    const bc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, baseH, 0),
      new THREE.Vector3(tip.x * 0.55, baseH + 0.42, tip.z * 0.55),
      tip,
    ]);
    grp.add(new THREE.Mesh(createTaperedTubeGeometry(bc, 5, 0.072 - i * 0.005, 0.016, 4), trunkMat));
    addCrossedLeafCards(grp, cardGeo, i % 3 === 0 ? matSage : matGold, tip.x, tip.y + 0.14, tip.z, 0.92 + (i % 2) * 0.18, ang, 0.42, 2);
    const mid = bc.getPointAt(0.58);
    addCrossedLeafCards(grp, cardGeo, matGold, mid.x, mid.y + 0.18, mid.z, 0.78, ang + 0.9, 0.48, 2);
  }
  addCrossedLeafCards(grp, cardGeo, matGold, 0.04, 3.88 * hS, 0.02, 1.05, seed, 0.36, 3);
  return grp;
}

export function buildBranchingCypressTree(trunkMat, seed = 1) {
  const grp = new THREE.Group();
  grp.name = 'TREE_BRANCHING_CYPRESS';
  const hS = 1.0 + (seed % 3) * 0.09;
  addFlaredRoots(grp, trunkMat, 0.17, seed + 4);

  const trunkPts = [
    new THREE.Vector3(0, -0.04, 0),
    new THREE.Vector3(0.05, 1.6 * hS, -0.03),
    new THREE.Vector3(-0.04, 3.4 * hS, 0.04),
    new THREE.Vector3(0.02, 4.9 * hS, 0),
  ];
  grp.add(new THREE.Mesh(createTaperedTubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 8, 0.16, 0.03, 6), trunkMat));

  const matA = makeSprayMaterial('cypress', 1, 0xb8dfc6);
  const matB = makeSprayMaterial('cypress', 2, 0x89bfa2);
  const cardGeo = new THREE.PlaneGeometry(0.95, 1.25);

  const tiers = 9;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const y = (1.15 + t * 3.85) * hS;
    const rad = (0.72 - t * 0.56);
    const sprays = i < 6 ? 4 : 3;
    for (let si = 0; si < sprays; si++) {
      const ang = (si / sprays) * Math.PI * 2 + i * 1.1 + seed;
      const sx = Math.cos(ang) * rad * 0.52;
      const sz = Math.sin(ang) * rad * 0.52;
      addCrossedLeafCards(grp, cardGeo, (i + si) % 2 === 0 ? matA : matB, sx, y, sz, 0.72 + (1 - t) * 0.44, ang, 0.28, 2);
    }
  }
  return grp;
}

export function buildBranchingWindsweptPine(trunkMat, seed = 1) {
  const grp = new THREE.Group();
  grp.name = 'TREE_BRANCHING_PINE';
  const lean = seed % 2 === 0 ? -1 : 1;
  addFlaredRoots(grp, trunkMat, 0.21, seed + 6);

  const trunkPts = [
    new THREE.Vector3(0, -0.04, 0),
    new THREE.Vector3(lean * 0.34, 0.95, 0.10),
    new THREE.Vector3(lean * 0.74, 2.02, -0.06),
    new THREE.Vector3(lean * 0.38, 3.05, 0.08),
    new THREE.Vector3(lean * -0.16, 3.78, -0.02),
  ];
  const trunk = new THREE.Mesh(createTaperedTubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 12, 0.20, 0.048, 7), trunkMat);
  trunk.castShadow = true; grp.add(trunk);

  const matA = makeSprayMaterial('pine', 1, 0xbfe3ca);
  const matB = makeSprayMaterial('pine', 2, 0x8ec0a4);
  const cardGeo = new THREE.PlaneGeometry(1.16, 1.05);

  const limbs = [
    { p0: [lean * 0.62, 1.88, -0.02], p1: [lean * 1.18, 2.05, 0.24], p2: [lean * 1.56, 2.18, 0.14] },
    { p0: [lean * 0.48, 2.58, 0.04], p1: [lean * 0.88, 2.74, -0.34], p2: [lean * 1.12, 2.86, -0.58] },
    { p0: [lean * 0.24, 3.02, 0.06], p1: [lean * -0.44, 3.16, 0.24], p2: [lean * -0.82, 3.26, 0.32] },
    { p0: [lean * -0.08, 3.55, 0.0], p1: [lean * -0.32, 3.78, -0.18], p2: [lean * -0.48, 3.92, -0.24] },
  ];
  for (let li = 0; li < limbs.length; li++) {
    const l = limbs[li];
    const bc = new THREE.CatmullRomCurve3([new THREE.Vector3(...l.p0), new THREE.Vector3(...l.p1), new THREE.Vector3(...l.p2)]);
    grp.add(new THREE.Mesh(createTaperedTubeGeometry(bc, 6, 0.082, 0.018, 5), trunkMat));
    for (let si = 0; si < 3; si++) {
      const pt = bc.getPointAt(0.45 + si * 0.27);
      addCrossedLeafCards(grp, cardGeo, si % 2 === 0 ? matA : matB, pt.x, pt.y + 0.16, pt.z, 0.86 + (si === 1 ? 0.22 : 0), seed + li * 1.3 + si, 0.62, 2);
    }
  }
  addCrossedLeafCards(grp, cardGeo, matA, lean * -0.16, 3.94, -0.02, 0.96, seed, 0.54, 3);
  return grp;
}

export function buildHangingIvyVine(length = 1.6, seed = 1, opts = {}) {
  const grp = new THREE.Group();
  const tintHex = Number.isFinite(opts?.tintHex) ? opts.tintHex : 0xa8d6b2;
  const mat = makeSprayMaterial('ivy', 1, tintHex);
  const segs = Math.max(2, Math.round(length * 1.25));
  const cardScale = Number.isFinite(opts?.cardScale) ? opts.cardScale : 1.0;
  const geo = new THREE.PlaneGeometry(0.42 * cardScale, 0.86 * cardScale);
  for (let i = 0; i < segs; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(Math.sin(seed + i * 1.2) * 0.06, -0.35 * cardScale - i * (length / segs), (i % 2) * 0.04);
    m.rotation.set(0.08, seed + i * 0.9, Math.sin(seed + i) * 0.14);
    grp.add(m);
  }
  return grp;
}

export function buildFernRosette(scale = 1.0, seed = 1, opts = {}) {
  const grp = new THREE.Group();
  const tintHex = Number.isFinite(opts?.tintHex) ? opts.tintHex : 0xb6deb8;
  const mat = makeSprayMaterial('fern', 1, tintHex);
  const geo = new THREE.PlaneGeometry(0.48, 0.72);
  geo.translate(0, 0.34, 0);
  const count = opts?.frondCount || 6;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + seed;
    const m = new THREE.Mesh(geo, mat);
    m.rotation.set(0.68 + (i % 2) * 0.22, ang, 0);
    m.scale.setScalar(scale * (0.85 + sHash(i + seed) * 0.32));
    grp.add(m);
  }
  return grp;
}

export function buildGrassAndReedsClump(mat, count = 9, height = 0.52, seed = 1) {
  const grp = new THREE.Group();
  const bladeGeo = new THREE.ConeGeometry(0.028, height, 3);
  bladeGeo.translate(0, height * 0.5, 0);
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + sHash(i * 2.1 + seed) * 0.8;
    const r = sHash(i * 3.7 + seed) * 0.24;
    const b = new THREE.Mesh(bladeGeo, mat);
    b.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
    b.rotation.set((sHash(i + seed) - 0.5) * 0.38, ang, (sHash(i * 1.9 + seed) - 0.5) * 0.38);
    b.scale.set(1, 0.65 + sHash(i * 4.3 + seed) * 0.75, 1);
    grp.add(b);
  }
  return grp;
}

export function buildMoundedSoilBed(width, depth, soilMat, pebbleMat, flowerMats = [], seed = 1) {
  const grp = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, depth, 10, 10);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (width * 0.5);
    const nz = z / (depth * 0.5);
    const mound = Math.max(0, 1.0 - Math.min(1, nx * nx + nz * nz)) * 0.22;
    const bump = (Math.sin(x * 6.5 + seed) * Math.cos(z * 5.8 - seed)) * 0.035;
    pos.setY(i, 0.16 + mound + bump);
  }
  geo.computeVertexNormals();
  const soil = new THREE.Mesh(geo, soilMat);
  soil.receiveShadow = true;
  grp.add(soil);

  // River pebbles nestled into dark organic soil
  const pebGeo = createDisplacedRockGeometry(0.08, 0, seed + 1, 0.22, 0.4);
  for (let i = 0; i < 8; i++) {
    const ang = sHash(i * 4.7 + seed) * Math.PI * 2;
    const r = 0.28 + sHash(i * 2.9 + seed) * 0.42;
    const peb = new THREE.Mesh(pebGeo, pebbleMat);
    peb.position.set(Math.cos(ang) * width * r * 0.55, 0.22, Math.sin(ang) * depth * r * 0.55);
    peb.scale.set(0.9 + sHash(i) * 0.9, 0.55, 0.8 + sHash(i * 2) * 0.7);
    peb.rotation.y = ang;
    grp.add(peb);
  }

  // Lush woodland fern rosettes framing roots
  for (let fi = 0; fi < 3; fi++) {
    const fa = fi * 2.1 + seed;
    const fern = buildFernRosette(0.76 + (fi % 2) * 0.18, seed + fi);
    fern.position.set(Math.cos(fa) * width * 0.28, 0.21, Math.sin(fa) * depth * 0.28);
    grp.add(fern);
  }

  // Delicate clustered wildflower stems & petals
  if (flowerMats.length > 0) {
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x355c34, roughness: 0.88 });
    const stemGeo = new THREE.CylinderGeometry(0.012, 0.015, 0.24, 4);
    const petalGeo = new THREE.OctahedronGeometry(0.068, 0);
    for (let fl = 0; fl < 7; fl++) {
      const ang = fl * 0.95 + seed * 1.4;
      const fx = Math.cos(ang) * width * 0.34;
      const fz = Math.sin(ang) * depth * 0.32;
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.set(fx, 0.30, fz);
      grp.add(stem);
      const bloom = new THREE.Mesh(petalGeo, flowerMats[fl % flowerMats.length]);
      bloom.position.set(fx, 0.42 + (fl % 2) * 0.05, fz);
      bloom.scale.set(1.25, 0.55, 1.25);
      grp.add(bloom);
    }
  }
  return grp;
}

export function buildSculptedBoulderCluster({ rockMat, mossRockMat, mossMat, seed = 1, scale = 1.0, count = 4 }) {
  const grp = new THREE.Group();
  grp.name = 'SCULPTED_BOULDER_CLUSTER';
  for (let i = 0; i < count; i++) {
    const sz = (i === 0 ? 0.92 : 0.44 + sHash(i * 3.1 + seed) * 0.36) * scale;
    const geo = createDisplacedRockGeometry(sz, 1, seed + i * 2.7, 0.28, 0.38);
    const rock = new THREE.Mesh(geo, i % 2 === 0 ? mossRockMat : rockMat);
    const ang = i * 1.85 + seed;
    const dist = i === 0 ? 0 : sz * 0.95 + 0.22 * scale;
    rock.position.set(Math.cos(ang) * dist, sz * 0.34, Math.sin(ang) * dist * 0.85);
    rock.scale.set(1.18 + sHash(i + seed) * 0.28, 0.72 + sHash(i * 2 + seed) * 0.42, 1.0 + sHash(i * 3 + seed) * 0.25);
    rock.rotation.set((sHash(i + seed) - 0.5) * 0.25, ang, (sHash(i * 5 + seed) - 0.5) * 0.22);
    rock.castShadow = true;
    rock.receiveShadow = true;
    grp.add(rock);

    // Subtle moss shelf tucked onto boulder shoulder
    if (i < 2) {
      const mossCap = new THREE.Mesh(createDisplacedRockGeometry(sz * 0.42, 0, seed + i + 9, 0.12, 0.65), mossMat);
      mossCap.position.set(rock.position.x - sz * 0.12, rock.position.y + sz * 0.44, rock.position.z + sz * 0.10);
      mossCap.scale.set(1.3, 0.30, 1.1);
      grp.add(mossCap);
    }
  }
  return grp;
}

export function disposeFloraTexCache() {
  for (const tex of _texCache.values()) {
    try { tex?.dispose?.(); } catch (_) {}
  }
  _texCache.clear();
}

const _ecoMatCache = new Map();

function _getCachedEcoMat(key, factory) {
  let mat = _ecoMatCache.get(key);
  if (!mat) {
    mat = factory();
    _ecoMatCache.set(key, mat);
  }
  return mat;
}

export function disposeEcoMatCache() {
  for (const mat of _ecoMatCache.values()) {
    try { mat?.dispose?.(); } catch (_) {}
  }
  _ecoMatCache.clear();
}

function _tagEcoMat(mat, family, id, roughness = 0.78) {
  mat.userData = mat.userData || {};
  mat.userData.asciiMaterialFamily = family;
  mat.userData.asciiMaterialId = id;
  mat.userData.asciiRoughnessOverride = roughness;
  return mat;
}

/**
 * ECO-E4 (`fungi_seep_polypore`): Tiered crescent bracket shelves hugging damp column bases.
 * Stylized ASCII-legible scale (~0.24–0.40m shelf span) so forms read cleanly at 4×6 cell resolution.
 */
export function buildSeepShelfPolypore3D(seed = 1, scale = 1.0) {
  const grp = new THREE.Group();
  grp.name = 'ECO_FUNGI_SEEP_POLYPORE';
  grp.userData.ecoSpeciesId = 'fungi_seep_polypore';
  grp.userData.ecoAnimProfile = 'spore_release_drift';
  const topMat = _getCachedEcoMat('polypore_top', () => _tagEcoMat(new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.86, metalness: 0.02 }), 'BONE', 8, 0.86));
  const rimMat = _getCachedEcoMat('polypore_rim', () => _tagEcoMat(new THREE.MeshStandardMaterial({ color: 0xc2b9a5, roughness: 0.78, metalness: 0.02 }), 'BONE', 8, 0.78));
  for (let i = 0; i < 4; i++) {
    const r = (0.28 - i * 0.042 + sHash(seed + i * 3.1) * 0.03) * scale;
    const shelf = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.74, 0.055 * scale, 7, 1, false, 0, Math.PI * 1.18), i % 2 === 0 ? topMat : rimMat);
    shelf.position.set(0, (i * 0.088 + 0.035) * scale, (i % 2 === 0 ? 0.025 : -0.015) * scale);
    shelf.rotation.set(0.08, -Math.PI * 0.55 + (sHash(seed + i) - 0.5) * 0.55, 0);
    shelf.scale.set(1.24, 1.0, 0.80);
    grp.add(shelf);
  }
  return grp;
}

/**
 * ECO-E4 (`fungi_quartz_cap`): Slender translucent pale stems + angled bell caps legible in wet rubble.
 */
export function buildQuartzCapMushroomCluster3D(seed = 1, scale = 1.0) {
  const grp = new THREE.Group();
  grp.name = 'ECO_FUNGI_QUARTZ_CAP';
  grp.userData.ecoSpeciesId = 'fungi_quartz_cap';
  grp.userData.ecoAnimProfile = 'spore_release_drift';
  const stemMat = _getCachedEcoMat('quartz_stem', () => _tagEcoMat(new THREE.MeshStandardMaterial({ color: 0xb0b8c2, roughness: 0.80, metalness: 0.0 }), 'BONE', 8, 0.80));
  const capMat = _getCachedEcoMat('quartz_cap', () => _tagEcoMat(new THREE.MeshStandardMaterial({ color: 0xcbe0ee, roughness: 0.52, metalness: 0.04, emissive: 0x1e3850, emissiveIntensity: 0.28 }), 'ICE', 10, 0.52));
  for (let i = 0; i < 4; i++) {
    const h = (0.18 + sHash(seed + i * 5.3) * 0.16) * scale;
    const ang = (i / 4) * Math.PI * 2 + seed * 0.9;
    const off = (i === 0 ? 0 : 0.11 + sHash(seed + i) * 0.06) * scale;
    const x = Math.cos(ang) * off;
    const z = Math.sin(ang) * off;
    const lean = (sHash(seed + i * 2.1) - 0.5) * 0.28;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.020 * scale, 0.030 * scale, h, 5), stemMat);
    stem.position.set(x, h * 0.5, z);
    stem.rotation.z = lean;
    grp.add(stem);
    const cap = new THREE.Mesh(new THREE.ConeGeometry((0.075 + (i === 0 ? 0.032 : 0)) * scale, 0.088 * scale, 6), capMat);
    cap.position.set(x - Math.sin(lean) * h * 0.5, h + 0.022 * scale, z);
    cap.rotation.z = lean * 1.1;
    grp.add(cap);
  }
  return grp;
}

/**
 * ECO-E4 (`fungi_spore_lantern`): Overarching bell caps with cool jade luciferin rim glow (`briar_abyss`).
 */
export function buildSporeLanternFungusCluster3D(seed = 1, scale = 1.0) {
  const grp = new THREE.Group();
  grp.name = 'ECO_FUNGI_SPORE_LANTERN';
  grp.userData.ecoSpeciesId = 'fungi_spore_lantern';
  grp.userData.ecoAnimProfile = 'bioluminescence_breath';
  const stalkMat = _getCachedEcoMat('spore_stalk', () => _tagEcoMat(new THREE.MeshStandardMaterial({ color: 0x4c463d, roughness: 0.88 }), 'WOOD', 3, 0.88));
  const capMat = _tagEcoMat(new THREE.MeshStandardMaterial({ color: 0x52a898, roughness: 0.42, emissive: 0x1e7a6e, emissiveIntensity: 0.55 }), 'CRYSTAL', 12, 0.42);
  grp.userData.ecoPulseMats = [capMat];
  grp.userData.ecoBaseEmissive = [0.55];
  for (let i = 0; i < 3; i++) {
    const h = (0.30 + i * 0.11 + sHash(seed + i * 4.1) * 0.06) * scale;
    const x = Math.cos(i * 2.2 + seed) * 0.11 * scale;
    const z = Math.sin(i * 2.2 + seed) * 0.11 * scale;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x + 0.05 * scale, h * 0.55, z),
      new THREE.Vector3(x + 0.11 * scale, h, z + (i - 1) * 0.03 * scale),
    ]);
    const stalk = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.024 * scale, 5, false), stalkMat);
    grp.add(stalk);
    const bell = new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0.010 * scale, 0.10 * scale),
      new THREE.Vector2(0.095 * scale, 0.055 * scale),
      new THREE.Vector2(0.135 * scale, 0.0),
    ], 8), capMat);
    bell.position.set(x + 0.11 * scale, h - 0.065 * scale, z + (i - 1) * 0.03 * scale);
    grp.add(bell);
  }
  return grp;
}

/**
 * ECO-E4 (`flora_moonblossom`): Delicate 4-petal pale ice-blue star blooms legible in wet seams.
 */
export function buildMoonblossomTuft3D(seed = 1, scale = 1.0) {
  const grp = new THREE.Group();
  grp.name = 'ECO_FLORA_MOONBLOSSOM';
  grp.userData.ecoSpeciesId = 'flora_moonblossom';
  grp.userData.ecoAnimProfile = 'bioluminescence_breath';
  const stemMat = _getCachedEcoMat('moon_stem', () => _tagEcoMat(new THREE.MeshStandardMaterial({ color: 0x426a58, roughness: 0.85 }), 'VEGETATION', 13, 0.85));
  const petalMat = _tagEcoMat(new THREE.MeshStandardMaterial({ color: 0x9ce2f2, roughness: 0.38, emissive: 0x2c7894, emissiveIntensity: 0.48 }), 'CRYSTAL', 12, 0.38);
  const coreMat = _tagEcoMat(new THREE.MeshStandardMaterial({ color: 0xe6f8ff, roughness: 0.30, emissive: 0x6ac8e2, emissiveIntensity: 0.65 }), 'CRYSTAL', 12, 0.30);
  grp.userData.ecoPulseMats = [petalMat, coreMat];
  grp.userData.ecoBaseEmissive = [0.48, 0.65];
  grp.userData.ecoPhaseSeed = sHash(seed * 3.17);
  for (let i = 0; i < 3; i++) {
    const h = (0.20 + sHash(seed + i * 3.7) * 0.12) * scale;
    const bx = Math.cos(i * 2.1 + seed) * 0.11 * scale;
    const bz = Math.sin(i * 2.1 + seed) * 0.11 * scale;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * scale, 0.016 * scale, h, 4), stemMat);
    stem.position.set(bx, h * 0.5, bz);
    stem.rotation.z = (sHash(seed + i) - 0.5) * 0.25;
    grp.add(stem);
    const flower = new THREE.Group();
    flower.position.set(bx, h + 0.012 * scale, bz);
    for (let p = 0; p < 4; p++) {
      const pa = (p / 4) * Math.PI * 2 + seed * 0.4;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.036 * scale, 0.095 * scale, 3), petalMat);
      petal.rotation.set(Math.PI * 0.40, pa, 0);
      petal.position.set(Math.sin(pa) * 0.048 * scale, 0.008 * scale, Math.cos(pa) * 0.048 * scale);
      flower.add(petal);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.025 * scale, 0), coreMat);
    flower.add(core);
    grp.add(flower);
  }
  return grp;
}

/**
 * ECO-E4 (`fauna_cave_moth`): Swept-wing dusty-ivory moths orbiting static brazier sockets.
 */
export function buildAmbientMothCluster3D(count = 3, seed = 1) {
  const grp = new THREE.Group();
  grp.name = 'ECO_FAUNA_CAVE_MOTH_CLUSTER';
  grp.userData.ecoSpeciesId = 'fauna_cave_moth';
  grp.userData.ecoAnimProfile = 'insect_flight_orbit';
  const wingMat = _tagEcoMat(new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.68, emissive: 0x4e4228, emissiveIntensity: 0.35, side: THREE.DoubleSide, transparent: true, opacity: 0.46 }), 'FEATHERS', 7, 0.68);
  const moths = [];
  for (let i = 0; i < count; i++) {
    const moth = new THREE.Group();
    moth.userData.ecoPhaseSeed = sHash(seed + i * 7.1);
    const lWing = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.095, 3), wingMat);
    lWing.rotation.set(0.18, 0.0, Math.PI * 0.46);
    lWing.position.set(-0.044, 0, 0);
    const rWing = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.095, 3), wingMat);
    rWing.rotation.set(0.18, 0.0, -Math.PI * 0.46);
    rWing.position.set(0.044, 0, 0);
    moth.add(lWing, rWing);
    moth.userData.lWing = lWing;
    moth.userData.rWing = rWing;
    grp.add(moth);
    moths.push(moth);
  }
  grp.userData.moths = moths;
  grp.userData.wingMat = wingMat;
  return grp;
}

/**
 * ECO-E4 (`spore_release_drift`): Subtle ascending fungal spores anchored to damp fungi clusters.
 * Fade is driven via per-spore mesh scale so multiple clusters safely share the cached material.
 */
export function buildSporeDriftCluster3D(count = 4, seed = 1) {
  const grp = new THREE.Group();
  grp.name = 'ECO_FUNGI_SPORE_DRIFT';
  grp.userData.ecoAnimProfile = 'spore_release_drift';
  const mat = _getCachedEcoMat('spore_drift', () => _tagEcoMat(new THREE.MeshBasicMaterial({ color: 0xbce6dc, transparent: true, opacity: 0.54 }), 'CRYSTAL', 12, 0.40));
  const spores = [];
  const geo = new THREE.OctahedronGeometry(0.024, 0);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.userData.ecoPhaseSeed = sHash(seed + i * 11.3);
    grp.add(m);
    spores.push(m);
  }
  grp.userData.spores = spores;
  grp.userData.sporeMat = mat;
  return grp;
}



