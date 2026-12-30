/**
 * src/shared/world_scene_modular_kit.mjs
 *
 * Modular Citadel Entrance Calibration Kit & shared non-periodic fBM GLSL shaders.
 * Extracted from src/shared/three_world_scenes.mjs (M10 modular split) while keeping
 * full API parity and re-exports inside three_world_scenes.mjs.
 */

import * as THREE from 'three';
import { LIGHT_ARCHETYPES } from '../engine/ascii_light_solver.mjs';
import { createProceduralFireMaterial, tagAsciiMaterialFamily } from './webgl_ascii_shader.mjs';

export const PORTAL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SHARED_FBM_GLSL = /* glsl */ `
  float fHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float fNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float a = fHash(i);
    float b = fHash(i + vec2(1.0, 0.0));
    float c = fHash(i + vec2(0.0, 1.0));
    float d = fHash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }
  float fFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * fNoise(p);
      p = p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }
`;

export const PORTAL_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec3 uCoreColor;
  uniform vec3 uEdgeColor;
  varying vec2 vUv;
  ${SHARED_FBM_GLSL}

  void main() {
    // Deep velvety shadow interior directly behind Happi (luminance <= 0.08, zero doorway static)
    vec2 p = (vUv - vec2(0.5, 0.46)) * vec2(1.20, 1.48);
    float dist = length(p);
    float slowDrift = fFbm(p * 1.15 + vec2(uTime * 0.03, -uTime * 0.02));
    vec3 deepInterior = vec3(0.002, 0.004, 0.010);
    vec3 mutedSanctuary = mix(deepInterior, uEdgeColor * 0.03 + vec3(0.004, 0.008, 0.018), 0.20 + 0.12 * slowDrift);
    float outerRim = smoothstep(0.84, 0.99, dist) * smoothstep(0.08, 0.26, vUv.y);
    float centerShadowPocket = smoothstep(0.90, 0.22, dist);
    vec3 col = mix(mutedSanctuary, deepInterior, centerShadowPocket * 0.96);
    col += mix(uEdgeColor, uCoreColor, 0.22) * outerRim * 0.035;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const MIST_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;
  ${SHARED_FBM_GLSL}

  void main() {
    float n = fFbm(vec2(vUv.x * 3.8 + uTime * 0.08, vUv.y * 2.4 - uTime * 0.03));
    float n2 = fFbm(vec2(vUv.x * 6.5 - uTime * 0.05, vUv.y * 3.2));
    float band = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
    float alpha = band * mix(n, n2, 0.45) * 0.30;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const LIQUID_POOL_MASK_GLSL = /* glsl */ `
  float liquidPoolRim(vec2 uv, vec2 seed) {
    vec2 p = (uv - 0.5) * 2.0;
    float warpA = fFbm(p * 1.75 + seed) - 0.5;
    float warpB = fFbm(p * 3.10 + seed.yx * 1.37 + vec2(4.2, -2.7)) - 0.5;
    float lobe = 1.0 + 0.22 * sin(atan(p.y, p.x) * 3.0 + seed.x);
    float d = length(p * vec2(1.0, 0.90)) * lobe + warpA * 0.44 + warpB * 0.18;
    float edgeFade = smoothstep(0.98, 0.72, max(abs(p.x), abs(p.y)));
    return smoothstep(0.88, 0.48, d) * edgeFade;
  }
`;

export const LIQUID_POOL_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec2 uSeed;
  uniform vec3 uBaseColor;
  uniform vec3 uGlowColor;
  varying vec2 vUv;
  ${SHARED_FBM_GLSL}
  ${LIQUID_POOL_MASK_GLSL}

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float warp = fFbm(p * 1.8 + uSeed) - 0.5;
    float d = length(p * vec2(1.0, 0.90)) + warp * 0.40;
    float flow = fFbm(p * 2.7 + uSeed * 0.4 + vec2(uTime * 0.11, -uTime * 0.09));
    float glint = fFbm(p * 4.4 + uSeed * 0.7 + vec2(-uTime * 0.14 + flow, uTime * 0.08));
    float sheen = smoothstep(0.52, 0.88, glint * 0.70 + flow * 0.30);
    float rim = liquidPoolRim(vUv, uSeed);
    if (rim <= 0.004) discard;
    vec3 col = mix(uBaseColor, uGlowColor, sheen * 0.34 + (1.0 - min(1.0, d)) * 0.10);
    gl_FragColor = vec4(col, rim * 0.68);
  }
`;

export const LIQUID_POOL_AUX_FRAG = /* glsl */ `
  precision highp float;
  uniform float uMatIdNorm;
  uniform float uRoughness;
  uniform vec2 uSeed;
  varying vec3 vAuxViewNormal;
  varying vec2 vAuxUv;
  ${SHARED_FBM_GLSL}
  ${LIQUID_POOL_MASK_GLSL}

  void main() {
    float rim = liquidPoolRim(vAuxUv, uSeed);
    if (rim < 0.28) discard;
    vec3 n = normalize(vAuxViewNormal);
    gl_FragColor = vec4(uMatIdNorm, n.x * 0.5 + 0.5, n.y * 0.5 + 0.5, uRoughness);
  }
`;

function defaultModularMat(kind, fallbackHex, roughness = 0.82, metalness = 0.08) {
  const fam = kind === 'gold' || kind === 'trim' ? 'GOLD'
    : (kind === 'metal' || kind === 'iron' ? 'METAL'
      : (kind === 'wood' ? 'WOOD'
        : (kind === 'foliage' || kind === 'moss' ? 'VEGETATION'
          : (kind === 'crystal' ? 'CRYSTAL' : 'STONE'))));
  return tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ color: fallbackHex, roughness, metalness }), fam);
}

export function buildFlutedPillar(radius, height, flutes, stoneMat, trimMat) {
  const grp = new THREE.Group();
  const subPlinth = new THREE.Mesh(new THREE.BoxGeometry(radius * 3.15, 0.30, radius * 3.15), stoneMat);
  subPlinth.position.y = 0.15;
  subPlinth.castShadow = true;
  subPlinth.receiveShadow = true;
  grp.add(subPlinth);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.55, 0.34, radius * 2.55), stoneMat);
  plinth.position.y = 0.47;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  grp.add(plinth);
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.14, radius * 0.15, 6, 12), trimMat);
  baseRing.rotation.x = Math.PI * 0.5;
  baseRing.position.y = 0.68;
  grp.add(baseRing);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 1.0, Math.max(1, height - 1.32), Math.max(10, flutes)), stoneMat);
  shaft.position.y = 0.68 + (height - 1.32) * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  grp.add(shaft);
  const midCollar = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.96, radius * 0.11, 6, 12), trimMat);
  midCollar.rotation.x = Math.PI * 0.5;
  midCollar.position.y = height * 0.54;
  grp.add(midCollar);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.44, radius * 0.90, 0.56, Math.max(10, flutes)), stoneMat);
  cap.position.y = height - 0.54;
  cap.castShadow = true;
  cap.receiveShadow = true;
  grp.add(cap);
  const abacus = new THREE.Mesh(new THREE.BoxGeometry(radius * 3.10, 0.36, radius * 3.10), trimMat);
  abacus.position.y = height - 0.14;
  abacus.castShadow = true;
  grp.add(abacus);
  return grp;
}

export function buildWarlockStatue(stoneMat, trimMat, glowMat) {
  const grp = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.44, 8), stoneMat);
  plinth.position.y = 0.22;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  grp.add(plinth);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.14, 8), trimMat);
  collar.position.y = 0.50;
  grp.add(collar);
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 1.55, 7), stoneMat);
  robe.position.y = 1.34;
  robe.castShadow = true;
  robe.receiveShadow = true;
  grp.add(robe);
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.48), stoneMat);
  mantle.position.y = 2.02;
  mantle.castShadow = true;
  grp.add(mantle);
  const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 6), stoneMat);
  cowl.position.set(0, 2.42, 0.04);
  cowl.castShadow = true;
  grp.add(cowl);
  if (glowMat) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.12), glowMat);
    visor.position.set(0, 2.30, 0.22);
    grp.add(visor);
  }
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.65, 0.06), trimMat);
  blade.position.set(0, 1.38, 0.34);
  grp.add(blade);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.10), trimMat);
  guard.position.set(0, 1.88, 0.35);
  grp.add(guard);
  return grp;
}

function buildFallbackIronBrazier(ironMat, emberMat, seed = 0) {
  const grp = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.40, 0.18),
    new THREE.Vector2(0.19, 0.36),
    new THREE.Vector2(0.16, 1.05),
    new THREE.Vector2(0.28, 1.24),
    new THREE.Vector2(0.56, 1.48),
    new THREE.Vector2(0.62, 1.72),
    new THREE.Vector2(0.52, 1.72),
    new THREE.Vector2(0.36, 1.44),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 12), ironMat);
  body.castShadow = true;
  body.receiveShadow = true;
  grp.add(body);
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.16, 10), emberMat);
  embers.position.y = 1.62;
  grp.add(embers);
  const cp = LIGHT_ARCHETYPES.fire_brazier.corePalette;
  const mat = createProceduralFireMaterial({ seed, coreColor: cp.core, midColor: cp.mid, outerColor: cp.outer });
  const flameGrp = new THREE.Group();
  const geo = new THREE.PlaneGeometry(1.22, 1.78);
  geo.translate(0, 0.89, 0);
  const pA = new THREE.Mesh(geo, mat);
  flameGrp.add(pA);
  flameGrp.position.y = 1.62;
  grp.add(flameGrp);
  return { group: grp, flameGroup: flameGrp, flameMat: mat };
}

/** 1. Modular Structural Column */
export function buildModularCitadelColumn(opts = {}) {
  const radius = Number(opts.radius) || 0.52;
  const height = Number(opts.height) || 6.4;
  const flutes = Math.max(8, Math.round(Number(opts.flutes) || 10));
  const variant = opts.variant === 'weathered' || opts.variant === 'repaired' ? opts.variant : 'intact';
  const stoneMat = opts.stoneMat || defaultModularMat('stone', 0x475569, 0.86, 0.05);
  const trimMat = opts.trimMat || defaultModularMat('trim', 0xc29e58, 0.52, 0.62);
  const ironMat = opts.ironMat || defaultModularMat('iron', 0x4b5563, 0.48, 0.78);
  const mossMat = opts.mossMat || defaultModularMat('moss', 0x2f6b47, 0.92, 0.02);

  const grp = buildFlutedPillar(radius, height, flutes, stoneMat, trimMat);
  grp.name = `CITADEL_MOD_COLUMN_${variant.toUpperCase()}`;

  const footpad = new THREE.Mesh(new THREE.BoxGeometry(radius * 3.45, 0.14, radius * 3.45), stoneMat);
  footpad.name = 'COL_FOUNDATION_FOOTPAD';
  footpad.position.y = 0.07;
  footpad.receiveShadow = true;
  grp.add(footpad);

  for (let si = 0; si < 4; si++) {
    const sa = (si * Math.PI) * 0.5 + Math.PI * 0.25;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.34, radius * 1.65, radius * 0.30), trimMat);
    rib.name = `COL_VAULT_SPRINGER_${si}`;
    rib.position.set(Math.cos(sa) * radius * 0.92, height - radius * 0.45, Math.sin(sa) * radius * 0.92);
    rib.rotation.set(Math.sin(sa) * 0.46, sa, -Math.cos(sa) * 0.46);
    rib.castShadow = true;
    grp.add(rib);
  }

  if (variant === 'repaired') {
    for (const frac of [0.32, 0.68]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.95, radius * 0.075, 6, 14), ironMat);
      strap.name = `COL_REPAIR_STRAP_${Math.round(frac * 100)}`;
      strap.rotation.x = Math.PI * 0.5;
      strap.position.y = height * frac;
      grp.add(strap);
      for (let ri = 0; ri < 4; ri++) {
        const a = ri * Math.PI * 0.5 + 0.4;
        const rivet = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.12, radius * 0.18, radius * 0.12), trimMat);
        rivet.position.set(Math.cos(a) * radius * 0.98, height * frac, Math.sin(a) * radius * 0.98);
        grp.add(rivet);
      }
    }
  } else if (variant === 'weathered') {
    const chip = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.46, 0), stoneMat);
    chip.name = 'COL_WEATHERED_RUBBLE';
    chip.position.set(radius * 1.15, radius * 0.24, radius * 0.75);
    chip.scale.set(1.2, 0.65, 0.95);
    chip.rotation.set(0.2, 0.7, 0.15);
    chip.castShadow = true;
    chip.receiveShadow = true;
    grp.add(chip);

    const lichen = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.52, 0), mossMat);
    lichen.name = 'COL_CREVICE_MOSS';
    lichen.position.set(-radius * 0.92, 0.54, radius * 0.82);
    lichen.scale.set(1.3, 0.45, 0.9);
    grp.add(lichen);
  }
  return grp;
}

/** 2. Modular Load-Bearing Arch */
export function buildModularCitadelArch(opts = {}) {
  const spanRadius = Number(opts.spanRadius) || 2.35;
  const springY = Number(opts.springY) || 4.15;
  const archScaleY = Number(opts.archScaleY) || 1.24;
  const voussoirCount = Math.max(7, Math.round(Number(opts.voussoirCount) || 11));
  const stoneMat = opts.stoneMat || defaultModularMat('stone', 0x475569, 0.86, 0.05);
  const trimMat = opts.trimMat || defaultModularMat('trim', 0xc29e58, 0.52, 0.62);

  const grp = new THREE.Group();
  grp.name = 'CITADEL_MOD_ARCH';

  const archCrown = new THREE.Mesh(new THREE.TorusGeometry(spanRadius, 0.32, 8, 22, Math.PI), stoneMat);
  archCrown.name = 'ARCH_SOFFIT_BACKING';
  archCrown.position.set(0, springY, 0);
  archCrown.scale.set(1.0, archScaleY, 1.0);
  archCrown.castShadow = true;
  archCrown.receiveShadow = true;
  grp.add(archCrown);

  const midIdx = Math.floor(voussoirCount / 2);
  for (let i = 0; i < voussoirCount; i++) {
    const t = i / (voussoirCount - 1);
    const angle = Math.PI * (0.06 + t * 0.88);
    const isKeystone = i === midIdx;
    const vx = Math.cos(angle) * (spanRadius + (isKeystone ? 0.10 : 0.03));
    const vy = springY + Math.sin(angle) * (spanRadius * archScaleY + (isKeystone ? 0.14 : 0.04));
    const vW = isKeystone ? 0.54 : 0.44;
    const vH = isKeystone ? 0.68 : 0.58 + ((i & 1) ? 0.05 : -0.02);
    const vD = isKeystone ? 0.82 : 0.74;
    const block = new THREE.Mesh(new THREE.BoxGeometry(vW, vH, vD), isKeystone ? stoneMat : stoneMat);
    block.name = isKeystone ? 'ARCH_KEYSTONE_BLOCK' : `ARCH_VOUSSOIR_${i}`;
    block.position.set(vx, vy, isKeystone ? 0.06 : 0.0);
    block.rotation.z = angle - Math.PI * 0.5;
    block.castShadow = true;
    block.receiveShadow = true;
    grp.add(block);
  }

  const innerRib = new THREE.Mesh(new THREE.TorusGeometry(spanRadius - 0.33, 0.11, 6, 18, Math.PI), trimMat);
  innerRib.name = 'ARCH_BRONZE_INNER_RIB';
  innerRib.position.set(0, springY, 0.16);
  innerRib.scale.set(1.0, archScaleY - 0.02, 1.0);
  grp.add(innerRib);

  const outerHood = new THREE.Mesh(new THREE.TorusGeometry(spanRadius + 0.38, 0.12, 6, 22, Math.PI), stoneMat);
  outerHood.name = 'ARCH_OUTER_HOOD_MOLD';
  outerHood.position.set(0, springY, 0.22);
  outerHood.scale.set(1.0, archScaleY + 0.03, 1.0);
  outerHood.castShadow = true;
  grp.add(outerHood);

  for (let mi = 0; mi < 7; mi++) {
    const a = (mi / 6) * Math.PI;
    const boss = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), trimMat);
    boss.position.set(Math.cos(a) * spanRadius, springY + Math.sin(a) * spanRadius * archScaleY, 0.38);
    grp.add(boss);
  }

  // Subtle carved limestone lotus capstone (no tall yellow spike jamming into the gable medallion!)
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.58, 6), stoneMat);
  finial.name = 'ARCH_CROWN_FINIAL';
  finial.position.set(0, springY + spanRadius * archScaleY + 0.62, 0.06);
  finial.rotation.y = Math.PI / 6;
  finial.castShadow = true;
  grp.add(finial);

  for (const sx of [-spanRadius, spanRadius]) {
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 6), stoneMat);
    spire.name = sx < 0 ? 'ARCH_PINNACLE_L' : 'ARCH_PINNACLE_R';
    spire.position.set(sx, springY + 1.88, 0);
    spire.rotation.y = Math.PI / 6;
    spire.castShadow = true;
    grp.add(spire);
  }
  return grp;
}

/** 3. Modular Stair Section */
export function buildModularCitadelStairSection(opts = {}) {
  const marbleMat = opts.marbleMat || defaultModularMat('marble', 0x475670, 0.64, 0.14);
  const stoneMat = opts.stoneMat || defaultModularMat('stone', 0x3b4860, 0.84, 0.06);
  const trimMat = opts.trimMat || defaultModularMat('trim', 0xc29e58, 0.52, 0.62);

  const grp = new THREE.Group();
  grp.name = 'CITADEL_MOD_STAIR_SECTION';

  const stepSpecs = opts.steps || [
    { w: 7.4, h: 0.36, d: 1.5, y: 0.18, z: -0.6 },
    { w: 6.4, h: 0.36, d: 1.5, y: 0.54, z: -1.9 },
    { w: 5.8, h: 0.36, d: 3.8, y: 0.90, z: -4.2 },
  ];

  const riserShadowMat = tagAsciiMaterialFamily(
    new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.92, metalness: 0.03 }),
    'STONE'
  );
  for (let i = 0; i < stepSpecs.length; i++) {
    const s = stepSpecs[i];
    const riser = new THREE.Mesh(new THREE.BoxGeometry(s.w - 0.16, s.h - 0.07, s.d - 0.12), riserShadowMat);
    riser.name = `STAIR_RISER_${i}`;
    riser.position.set(0, s.y - 0.035, s.z);
    riser.castShadow = true;
    riser.receiveShadow = true;
    grp.add(riser);

    const tread = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.11, s.d + 0.06), marbleMat);
    tread.name = `STAIR_TREAD_${i}`;
    tread.position.set(0, s.y + s.h * 0.5 - 0.055, s.z + 0.03);
    tread.castShadow = true;
    tread.receiveShadow = true;
    grp.add(tread);

    const nosing = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.08, 0.055, 0.12), trimMat);
    nosing.name = `STAIR_NOSING_${i}`;
    nosing.position.set(0, s.y + s.h * 0.5 - 0.015, s.z + s.d * 0.5 + 0.04);
    nosing.receiveShadow = true;
    grp.add(nosing);
  }

  for (const sgn of [-1, 1]) {
    const side = sgn < 0 ? 'L' : 'R';
    const cheekLower = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 2.2), stoneMat);
    cheekLower.name = `STAIR_CHEEK_LOWER_${side}`;
    cheekLower.position.set(sgn * 3.72, 0.44, -0.85);
    cheekLower.castShadow = true;
    cheekLower.receiveShadow = true;
    grp.add(cheekLower);

    const cheekCap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 2.34), trimMat);
    cheekCap.position.set(sgn * 3.72, 0.92, -0.85);
    cheekCap.receiveShadow = true;
    grp.add(cheekCap);

    const newel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.12, 0.76), marbleMat);
    newel.name = `STAIR_NEWEL_${side}`;
    newel.position.set(sgn * 3.72, 0.56, 0.22);
    newel.castShadow = true;
    newel.receiveShadow = true;
    grp.add(newel);

    const newelCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.88), trimMat);
    newelCap.position.set(sgn * 3.72, 1.16, 0.22);
    grp.add(newelCap);
  }
  return grp;
}

/** 4. Modular Brazier */
export function buildModularCitadelBrazier(opts = {}) {
  const stoneMat = opts.stoneMat || defaultModularMat('stone', 0x42516b, 0.85, 0.06);
  const trimMat = opts.trimMat || defaultModularMat('trim', 0xc29e58, 0.52, 0.62);
  const ironMat = opts.ironMat || defaultModularMat('iron', 0x525e73, 0.50, 0.76);
  const emberMat = opts.emberMat || new THREE.MeshBasicMaterial({ color: LIGHT_ARCHETYPES.fire_brazier.corePalette.core });
  const seed = Number(opts.seed) || 1.3;
  const makeIronBrazier = typeof opts.buildIronBrazierFn === 'function' ? opts.buildIronBrazierFn : buildFallbackIronBrazier;

  const grp = new THREE.Group();
  grp.name = 'CITADEL_MOD_BRAZIER';

  const plinthA = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.22, 8), stoneMat);
  plinthA.name = 'BRAZIER_PLINTH_BASE';
  plinthA.position.y = 0.11;
  plinthA.castShadow = true;
  plinthA.receiveShadow = true;
  grp.add(plinthA);

  const plinthTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.10, 8), trimMat);
  plinthTrim.position.y = 0.27;
  grp.add(plinthTrim);

  const iron = makeIronBrazier(ironMat, emberMat, seed);
  iron.group.name = 'BRAZIER_IRON_VESSEL';
  iron.group.position.y = 0.30;
  grp.add(iron.group);

  const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.042, 6, 14), trimMat);
  rimBand.name = 'BRAZIER_BRONZE_RIM';
  rimBand.rotation.x = Math.PI * 0.5;
  rimBand.position.y = 1.92;
  grp.add(rimBand);

  return { group: grp, flameGroup: iron.flameGroup, flameMat: iron.flameMat };
}

/** 5. Modular Sculptural Detail */
export function buildModularCitadelSculpture(opts = {}) {
  const stoneMat = opts.stoneMat || defaultModularMat('stone', 0x42516b, 0.85, 0.06);
  const trimMat = opts.trimMat || defaultModularMat('trim', 0xc29e58, 0.52, 0.62);
  const eyeMat = opts.eyeMat || new THREE.MeshBasicMaterial({ color: LIGHT_ARCHETYPES.portal_cyan.corePalette.core });
  const side = opts.side === 'right' ? 'right' : 'left';
  const weathered = opts.weathered !== false;

  const grp = new THREE.Group();
  grp.name = `CITADEL_MOD_SCULPTURE_${side.toUpperCase()}`;

  const statue = buildWarlockStatue(stoneMat, trimMat, eyeMat);
  statue.name = 'SCULPTURE_GUARDIAN_FIGURE';
  if (weathered) {
    statue.rotation.z = side === 'left' ? 0.025 : -0.018;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.28, 0.08), trimMat);
    plaque.name = 'SCULPTURE_RELIEF_PLAQUE';
    plaque.position.set(0, 0.34, 0.66);
    grp.add(plaque);
  }
  grp.add(statue);
  return grp;
}

/** 6. Modular Natural Element */
export function buildModularCitadelNatureElement(opts = {}) {
  const mossMat = opts.mossMat || defaultModularMat('moss', 0x2f6b47, 0.90, 0.02);
  const leafMat = opts.leafMat || new THREE.MeshStandardMaterial({ color: 0x3f8f56, roughness: 0.84, metalness: 0.02, side: THREE.DoubleSide });
  const rootMat = opts.rootMat || defaultModularMat('wood', 0x3b2f26, 0.92, 0.02);
  const seed = Number(opts.seed) || 1.0;

  const grp = new THREE.Group();
  grp.name = 'CITADEL_MOD_NATURE_CLUSTER';

  for (let i = 0; i < 4; i++) {
    const a = (i * 1.65) + seed;
    const r = 0.14 + (i % 2) * 0.22;
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.06, 0), mossMat);
    mound.name = `NATURE_MOSS_PAD_${i}`;
    mound.position.set(Math.cos(a) * r, 0.08 + (i === 0 ? 0.05 : 0), Math.sin(a) * r);
    mound.scale.set(1.35, 0.48, 1.05);
    mound.rotation.y = a;
    mound.receiveShadow = true;
    grp.add(mound);
  }

  const bladeGeo = new THREE.ConeGeometry(0.055, 0.44, 3);
  bladeGeo.translate(0, 0.22, 0);
  for (let bi = 0; bi < 7; bi++) {
    const ba = (bi / 7) * Math.PI * 2 + seed * 0.7;
    const blade = new THREE.Mesh(bladeGeo, leafMat);
    blade.name = `NATURE_FERN_BLADE_${bi}`;
    blade.position.set(Math.cos(ba) * 0.18, 0.05, Math.sin(ba) * 0.18);
    blade.rotation.set(0.32 + (bi % 3) * 0.14, ba, (bi % 2 ? 1 : -1) * 0.22);
    blade.scale.setScalar(0.75 + (bi % 3) * 0.22);
    grp.add(blade);
  }

  const rootPts = [
    new THREE.Vector3(-0.36, 0.04, 0.10),
    new THREE.Vector3(-0.08, 0.14, -0.05),
    new THREE.Vector3(0.20, 0.22, 0.08),
    new THREE.Vector3(0.42, 0.06, -0.10),
  ];
  const rootCurve = new THREE.CatmullRomCurve3(rootPts);
  const rootMesh = new THREE.Mesh(new THREE.TubeGeometry(rootCurve, 8, 0.036, 5, false), rootMat);
  rootMesh.name = 'NATURE_CREEPING_ROOT';
  grp.add(rootMesh);

  return grp;
}

/** 7. Modular Grounded Walkable Sanctuary Portal Doorway (flush at y = 0!) */
export function buildModularCitadelPortal(opts = {}) {
  const stoneMat = opts.stoneMat || defaultModularMat('stone', 0x5c5349, 0.84, 0.06);
  const trimMat = opts.trimMat || defaultModularMat('trim', 0xc9a04e, 0.48, 0.62);
  const portalArch = opts.portalArch || LIGHT_ARCHETYPES.portal_cyan;

  const grp = new THREE.Group();
  grp.name = 'CITADEL_MOD_PORTAL';

  // Flush floor-level stone threshold sill & glowing welcome runes leading straight INTO the portal
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(4.40, 0.10, 1.35), stoneMat);
  threshold.name = 'PORTAL_THRESHOLD_SILL';
  threshold.position.set(0, 0.05, 0.18);
  threshold.receiveShadow = true;
  grp.add(threshold);

  const sillLip = new THREE.Mesh(new THREE.BoxGeometry(3.86, 0.04, 0.16), trimMat);
  sillLip.name = 'PORTAL_BRONZE_SILL_TRIM';
  sillLip.position.set(0, 0.11, 0.78);
  sillLip.receiveShadow = true;
  grp.add(sillLip);

  const nodeMat = new THREE.MeshBasicMaterial({ color: portalArch.corePalette.core });
  for (let ri = -2; ri <= 2; ri++) {
    const floorRune = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.20), nodeMat);
    floorRune.name = `PORTAL_FLOOR_RUNE_${ri + 2}`;
    floorRune.position.set(ri * 0.62, 0.11, 0.42);
    grp.add(floorRune);
  }

  // Grounded jamb bases & inner bronze door casing resting solidly on y = 0
  const doorHalfW = 2.02;
  const springY = 2.95;
  for (const sgn of [-1, 1]) {
    const side = sgn < 0 ? 'L' : 'R';
    const jambBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.56, 0.78), stoneMat);
    jambBase.name = `PORTAL_JAMB_BASE_${side}`;
    jambBase.position.set(sgn * (doorHalfW + 0.18), 0.28, -0.05);
    jambBase.castShadow = true;
    jambBase.receiveShadow = true;
    grp.add(jambBase);

    const jambShaft = new THREE.Mesh(new THREE.BoxGeometry(0.36, springY - 0.50, 0.58), stoneMat);
    jambShaft.name = `PORTAL_JAMB_SHAFT_${side}`;
    jambShaft.position.set(sgn * (doorHalfW + 0.14), 0.50 + (springY - 0.50) * 0.5, -0.08);
    jambShaft.castShadow = true;
    jambShaft.receiveShadow = true;
    grp.add(jambShaft);

    const innerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, springY, 0.28), trimMat);
    innerFrame.name = `PORTAL_INNER_CASING_${side}`;
    innerFrame.position.set(sgn * (doorHalfW + 0.02), springY * 0.5, -0.10);
    grp.add(innerFrame);
  }

  // Grounded arched doorway rune frame (conduitRing preserved for API compatibility)
  const conduitRing = new THREE.Mesh(new THREE.TorusGeometry(doorHalfW + 0.04, 0.11, 8, 28, Math.PI), trimMat);
  conduitRing.name = 'PORTAL_RUNE_CONDUIT_RING';
  conduitRing.position.set(0, springY, -0.08);
  conduitRing.scale.set(1.0, 1.15, 1.0);
  grp.add(conduitRing);

  // Subtle embedded bronze rune nodes around the arched doorway perimeter (starting at eye/shoulder height, never blocking floor entry!)
  for (let ni = 0; ni < 7; ni++) {
    const a = (ni / 6) * Math.PI;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), nodeMat);
    node.name = `PORTAL_RUNE_NODE_${ni}`;
    node.position.set(Math.cos(a) * (doorHalfW + 0.06), springY + Math.sin(a) * (doorHalfW + 0.06) * 1.15, 0.04);
    grp.add(node);
  }

  // Walkable floor-level swirling cyan mirror doorway (flush at y = 0.08 on top of threshold sill!)
  const portalShape = new THREE.Shape();
  portalShape.moveTo(-doorHalfW, 0);
  portalShape.lineTo(-doorHalfW, springY);
  portalShape.absarc(0, springY, doorHalfW, Math.PI, 0, true);
  portalShape.lineTo(doorHalfW, 0);
  portalShape.closePath();
  const portalGeo = new THREE.ShapeGeometry(portalShape, 24);
  const pPos = portalGeo.attributes.position;
  const pUv = portalGeo.attributes.uv;
  for (let i = 0; i < pPos.count; i++) {
    pUv.setXY(i, (pPos.getX(i) + doorHalfW) / (doorHalfW * 2), pPos.getY(i) / (springY + doorHalfW));
  }
  const portalMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(portalArch.corePalette.core) },
      uEdgeColor: { value: new THREE.Color(portalArch.corePalette.outer) },
    },
    vertexShader: PORTAL_VERT,
    fragmentShader: PORTAL_FRAG,
    transparent: true,
    side: THREE.DoubleSide,
  });
  // Deep abyssal sanctuary void backing directly behind the shadowed archway recess
  const backingGeo = new THREE.ShapeGeometry(portalShape, 24);
  const backingMat = new THREE.MeshBasicMaterial({ color: 0x020610, side: THREE.DoubleSide });
  const backingMesh = new THREE.Mesh(backingGeo, backingMat);
  backingMesh.name = 'PORTAL_VOID_BACKING';
  backingMesh.position.set(0, 0.08, -0.28);
  grp.add(backingMesh);

  const portalPlane = new THREE.Mesh(portalGeo, portalMat);
  portalPlane.name = 'PORTAL_ENERGY_MIRROR';
  portalPlane.position.set(0, 0.08, -0.20);
  grp.add(portalPlane);

  // Subdued recessed threshold spill so Happi's feet & cloak stay crisp against the dark doorway
  const stepGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(doorHalfW * 1.92, 0.95),
    new THREE.MeshBasicMaterial({
      color: portalArch.bounceLight.hex,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  stepGlow.name = 'PORTAL_THRESHOLD_SPILL';
  stepGlow.rotation.x = -Math.PI * 0.5;
  stepGlow.position.set(0, 0.115, 0.42);
  grp.add(stepGlow);

  return { group: grp, portalMat, conduitRing };
}
