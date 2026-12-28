/**
 * KIZUNA / Anvil2D — Engineer-Grade Multi-Order Modular Architectural Block & Pillar Kit
 *
 * Blender / CAD-inspired structural engineering library for the Start Screen Citadel,
 * all 5 Combat Biomes, Citadel Camp Hub, and Forge/Sandbox stages.
 *
 * Architectural & Physics Constitution:
 *  1. GRAVITY TRUTH: Every component anchors strictly at y = 0 (plinth/foundation seated on floor).
 *     Nothing floats in empty sky (no hanging sky-chains, no floating floor-pancake blobs).
 *  2. LOAD-PATH INTEGRITY: Columns carry stepped plinths, collars, capitals/dougong brackets,
 *     and overhead purlins/lintels; flying buttresses use true curved masonry voussoir arches
 *     anchored to grounded outer piers.
 *  3. CULTURAL SYNTHESIS: 6 distinct engineered pillar orders spanning Gothic, Tang-Song Xianxia,
 *     Inca Coricancha, Wuxia Pavilion, Mystical Sci-Fi Five-Signs Conduit, and Weathered Ruin.
 *  4. ZERO HOT-LOOP GC: Constructed once at scene build time using shared/clean Three.js geometry.
 */

import * as THREE from 'three';
import { tagAsciiMaterialFamily } from './webgl_ascii_shader.mjs';

export const PILLAR_ORDERS = Object.freeze([
  'gothic_compound_pier',
  'xianxia_dougong_column',
  'inca_corbelled_monolith',
  'wuxia_pavilion_post',
  'scifi_conduit_pylon',
  'weathered_ruin_stump',
  'filipino_bahay_torogan',
  'african_dry_stone_chevron',
]);

export const BIOME_PILLAR_ORDER_MAP = Object.freeze({
  obsidian_courtyard: ['gothic_compound_pier', 'xianxia_dougong_column'],
  amber_catacombs: ['african_dry_stone_chevron', 'inca_corbelled_monolith'],
  sunken_foundry: ['inca_corbelled_monolith', 'scifi_conduit_pylon'],
  briar_abyss: ['filipino_bahay_torogan', 'wuxia_pavilion_post'],
  astral_sanctum: ['scifi_conduit_pylon', 'xianxia_dougong_column'],
});

function defaultMaterials(mats = {}) {
  return {
    stone: mats.stone || tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.88, metalness: 0.08 }), 'STONE'),
    trim: mats.trim || tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ color: 0xc29540, roughness: 0.42, metalness: 0.68 }), 'GOLD'),
    iron: mats.iron || tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.56, metalness: 0.72 }), 'METAL'),
    wood: mats.wood || tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ color: 0x5c3424, roughness: 0.80, metalness: 0.06 }), 'WOOD'),
    crystal: mats.crystal || tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.25,
    }), 'CRYSTAL'),
    ceramic: mats.ceramic || tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34, metalness: 0.20 }), 'STONE'),
    soil: mats.soil || tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ color: 0x251b14, roughness: 0.96, metalness: 0.02 }), 'STONE'),
    foliage: mats.foliage || tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.84, metalness: 0.02 }), 'VEGETATION'),
    blossom: mats.blossom || tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      roughness: 0.45,
    }), 'VEGETATION'),
  };
}

function addMesh(parent, geo, mat, name, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Builds one of 6 engineered multi-part structural pillar orders.
 * Strictly grounded at y = 0, with >= 8 articulated structural components each.
 */
export function buildEngineeredPillar(order = 'gothic_compound_pier', opts = {}) {
  const m = defaultMaterials(opts.materials);
  const height = Math.max(1.8, Number(opts.height) || 4.8);
  const radius = Math.max(0.24, Number(opts.radius) || 0.48);
  const g = new THREE.Group();
  g.name = `ENG_PILLAR_${String(order).toUpperCase()}`;

  if (order === 'xianxia_dougong_column') {
    // 1. Stepped granite lotus drum base (Zhuchu 柱础)
    addMesh(g, new THREE.BoxGeometry(radius * 2.75, 0.24, radius * 2.75), m.stone, 'ZHUCHU_PLINTH', 0, 0.12, 0);
    addMesh(g, new THREE.CylinderGeometry(radius * 1.18, radius * 1.38, 0.30, 12), m.stone, 'ZHUCHU_LOTUS_DRUM', 0, 0.39, 0);
    addMesh(g, new THREE.TorusGeometry(radius * 1.12, 0.045, 6, 16), m.trim, 'ZHUCHU_BRONZE_RING', 0, 0.54, 0, Math.PI * 0.5, 0, 0);

    // 2. Gently tapered crimson-cedar / dark lacquer timber shaft
    const shaftH = Math.max(1.0, height - 1.35);
    addMesh(g, new THREE.CylinderGeometry(radius * 0.84, radius * 0.96, shaftH, 12), m.wood, 'DOUGONG_TIMBER_SHAFT', 0, 0.54 + shaftH * 0.5, 0);

    // 3. Forged bronze structural tension collars
    addMesh(g, new THREE.CylinderGeometry(radius * 0.95, radius * 0.95, 0.11, 12), m.trim, 'DOUGONG_MID_COLLAR', 0, 0.54 + shaftH * 0.45, 0);
    addMesh(g, new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, 0.12, 12), m.trim, 'DOUGONG_NECK_COLLAR', 0, 0.54 + shaftH - 0.06, 0);

    // 4. Three-tier interlocking cantilevered Dougong (斗拱) bracket cluster
    const bracketY = 0.54 + shaftH;
    addMesh(g, new THREE.BoxGeometry(radius * 2.05, 0.18, radius * 2.05), m.wood, 'DOUGONG_LUDOU_CAP', 0, bracketY + 0.09, 0);
    for (let tier = 0; tier < 3; tier++) {
      const ty = bracketY + 0.22 + tier * 0.19;
      const span = radius * (2.5 + tier * 0.82);
      const thick = 0.13;
      addMesh(g, new THREE.BoxGeometry(span, thick, radius * 0.56), m.wood, `DOUGONG_ARM_X_${tier}`, 0, ty, 0);
      addMesh(g, new THREE.BoxGeometry(radius * 0.56, thick, span), m.wood, `DOUGONG_ARM_Z_${tier}`, 0, ty, 0);
      // Small square Dou bearing blocks seated at bracket tips
      for (const s of [-1, 1]) {
        addMesh(g, new THREE.BoxGeometry(0.18, 0.12, 0.18), m.trim, `DOU_BLOCK_X_${tier}_${s}`, s * (span * 0.45), ty + 0.10, 0);
        addMesh(g, new THREE.BoxGeometry(0.18, 0.12, 0.18), m.trim, `DOU_BLOCK_Z_${tier}_${s}`, 0, ty + 0.10, s * (span * 0.45));
      }
    }
    // Load-bearing eaves purlin seat on top
    addMesh(g, new THREE.BoxGeometry(radius * 3.8, 0.16, radius * 3.8), m.stone, 'DOUGONG_PURLIN_SEAT', 0, bracketY + 0.78, 0);
    return g;
  }

  if (order === 'inca_corbelled_monolith') {
    // Battered trapezoidal Coricancha polygonal basalt masonry courses (tight mortarless steps)
    const courses = 6;
    const courseH = (height - 0.52) / courses;
    addMesh(g, new THREE.BoxGeometry(radius * 2.95, 0.24, radius * 2.95), m.stone, 'INCA_FOUNDATION_SLAB', 0, 0.12, 0);
    for (let c = 0; c < courses; c++) {
      const u = c / Math.max(1, courses - 1);
      const w = radius * (2.45 - u * 0.62);
      const cy = 0.24 + c * courseH + courseH * 0.5;
      addMesh(g, new THREE.BoxGeometry(w, courseH * 0.94, w), m.stone, `INCA_ASHLAR_COURSE_${c}`, 0, cy, 0);
      // Corner polygonal relief lugs
      if (c % 2 === 1) {
        addMesh(g, new THREE.BoxGeometry(w * 1.06, 0.07, w * 1.06), m.iron, `INCA_MORTISE_SEAM_${c}`, 0, cy - courseH * 0.45, 0);
      }
    }
    // Recessed Coricancha gold-bronze solar frieze band near upper third
    const friezeY = height * 0.68;
    const fw = radius * 2.02;
    addMesh(g, new THREE.BoxGeometry(fw, 0.22, fw), m.trim, 'INCA_SOLAR_FRIEZE', 0, friezeY, 0);
    // Corbelled monolithic capstone
    addMesh(g, new THREE.BoxGeometry(radius * 2.25, 0.16, radius * 2.25), m.stone, 'INCA_CORBEL_LOWER', 0, height - 0.24, 0);
    addMesh(g, new THREE.BoxGeometry(radius * 2.68, 0.18, radius * 2.68), m.trim, 'INCA_CORBEL_CAP', 0, height - 0.09, 0);
    return g;
  }

  if (order === 'wuxia_pavilion_post') {
    // Octagonal carved stone drum base + mortised timber post + physically bracketed lantern arm
    addMesh(g, new THREE.CylinderGeometry(radius * 1.32, radius * 1.48, 0.34, 8), m.stone, 'WUXIA_OCT_BASE', 0, 0.17, 0);
    addMesh(g, new THREE.CylinderGeometry(radius * 1.05, radius * 1.24, 0.22, 8), m.trim, 'WUXIA_COLLAR_BASE', 0, 0.45, 0);
    const shaftH = Math.max(1.2, height - 0.92);
    addMesh(g, new THREE.CylinderGeometry(radius * 0.78, radius * 0.88, shaftH, 8), m.wood, 'WUXIA_TIMBER_POST', 0, 0.56 + shaftH * 0.5, 0);
    // Forged iron tie-straps anchoring wood to stone & bracket
    addMesh(g, new THREE.CylinderGeometry(radius * 0.90, radius * 0.90, 0.12, 8), m.iron, 'WUXIA_STRAP_LOW', 0, 0.72, 0);
    const armY = Math.min(height - 0.55, Math.max(1.8, height * 0.72));
    addMesh(g, new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, 0.16, 8), m.iron, 'WUXIA_STRAP_BRACKET', 0, armY, 0);
    // Cantilevered structural wrought-iron lantern arm + diagonal gusset brace
    const side = opts.lanternSide === -1 ? -1 : 1;
    const armLen = radius * 2.2;
    addMesh(g, new THREE.BoxGeometry(armLen, 0.10, 0.10), m.iron, 'WUXIA_LANTERN_ARM', side * (radius * 0.8 + armLen * 0.5), armY, 0);
    addMesh(g, new THREE.BoxGeometry(armLen * 0.85, 0.08, 0.08), m.iron, 'WUXIA_LANTERN_BRACE', side * (radius * 0.8 + armLen * 0.32), armY - 0.24, 0, 0, 0, side * 0.58);
    // Physically mounted glowing lantern housing bolted directly underneath bracket tip
    const lx = side * (radius * 0.8 + armLen * 0.86);
    addMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6), m.iron, 'WUXIA_LANTERN_ROD', lx, armY - 0.12, 0);
    addMesh(g, new THREE.ConeGeometry(0.24, 0.14, 6), m.iron, 'WUXIA_LANTERN_ROOF', lx, armY - 0.24, 0);
    addMesh(g, new THREE.CylinderGeometry(0.16, 0.14, 0.30, 6), m.blossom, 'WUXIA_LANTERN_CORE', lx, armY - 0.44, 0);
    addMesh(g, new THREE.CylinderGeometry(0.19, 0.12, 0.08, 6), m.iron, 'WUXIA_LANTERN_BASE', lx, armY - 0.62, 0);
    // Carved roof bracket cap
    addMesh(g, new THREE.BoxGeometry(radius * 2.35, 0.22, radius * 2.35), m.wood, 'WUXIA_CAP_BLOCK', 0, height - 0.24, 0);
    addMesh(g, new THREE.ConeGeometry(radius * 1.75, 0.30, 4), m.trim, 'WUXIA_FINIAL_ROOF', 0, height - 0.02, 0, 0, Math.PI * 0.25, 0);
    return g;
  }

  if (order === 'scifi_conduit_pylon') {
    // Mystical Sci-Fi Five-Signs Conduit Pylon: bolted steel footplates, obsidian chassis, load ribs & crystal core channel
    addMesh(g, new THREE.BoxGeometry(radius * 2.9, 0.20, radius * 2.9), m.iron, 'PYLON_ANCHOR_PLATE', 0, 0.10, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addMesh(g, new THREE.BoxGeometry(0.26, 0.34, 0.26), m.trim, `PYLON_BOLT_FOOT_${sx}_${sz}`, sx * radius * 1.12, 0.24, sz * radius * 1.12);
      }
    }
    const coreH = Math.max(1.2, height - 0.72);
    addMesh(g, new THREE.CylinderGeometry(radius * 0.88, radius * 1.06, coreH, 8), m.stone, 'PYLON_OBSIDIAN_BODY', 0, 0.20 + coreH * 0.5, 0);
    // 4 vertical armored structural ribs + recessed luminous Five-Signs crystal conduit channels
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) * 0.5 + Math.PI * 0.25;
      addMesh(
        g,
        new THREE.BoxGeometry(0.18, coreH * 0.92, 0.28),
        m.iron,
        `PYLON_STEEL_RIB_${i}`,
        Math.cos(a) * radius * 0.96,
        0.22 + coreH * 0.5,
        Math.sin(a) * radius * 0.96,
        0,
        -a,
        0
      );
      const ca = i * Math.PI * 0.5;
      addMesh(
        g,
        new THREE.BoxGeometry(0.10, coreH * 0.74, 0.10),
        m.crystal,
        `PYLON_CRYSTAL_CONDUIT_${i}`,
        Math.cos(ca) * radius * 0.92,
        0.26 + coreH * 0.5,
        Math.sin(ca) * radius * 0.92
      );
    }
    // Containment emitter rings & cap
    addMesh(g, new THREE.TorusGeometry(radius * 1.04, 0.06, 6, 12), m.trim, 'PYLON_EMITTER_RING_LOW', 0, height * 0.42, 0, Math.PI * 0.5, 0, 0);
    addMesh(g, new THREE.TorusGeometry(radius * 0.98, 0.06, 6, 12), m.trim, 'PYLON_EMITTER_RING_HI', 0, height - 0.62, 0, Math.PI * 0.5, 0, 0);
    addMesh(g, new THREE.CylinderGeometry(radius * 1.18, radius * 0.95, 0.34, 8), m.iron, 'PYLON_CROWN_HOUSING', 0, height - 0.35, 0);
    addMesh(g, new THREE.OctahedronGeometry(radius * 0.42, 0), m.crystal, 'PYLON_APEX_CRYSTAL', 0, height - 0.06, 0);
    return g;
  }

  if (order === 'weathered_ruin_stump') {
    // Staggered weathered masonry drums + forged bronze repair tension bands + rooted fern tufts
    const stumpH = Math.max(1.5, Math.min(height, height * 0.72));
    addMesh(g, new THREE.BoxGeometry(radius * 2.85, 0.26, radius * 2.85), m.stone, 'RUIN_PLINTH', 0, 0.13, 0);
    const drums = 4;
    const drumH = (stumpH - 0.30) / drums;
    for (let d = 0; d < drums; d++) {
      const shiftX = (d % 2 === 0 ? 1 : -1) * 0.035 * d;
      const shiftZ = (d === 2 ? 0.04 : -0.02);
      const rTop = radius * (1.02 - d * 0.06);
      addMesh(g, new THREE.CylinderGeometry(rTop * 0.95, rTop, drumH * 0.94, 10), m.stone, `RUIN_DRUM_${d}`, shiftX, 0.26 + d * drumH + drumH * 0.5, shiftZ);
    }
    // Forged bronze tension strap holding cracked drum together
    addMesh(g, new THREE.CylinderGeometry(radius * 1.03, radius * 1.03, 0.11, 10), m.trim, 'RUIN_TENSION_STRAP', 0, 0.26 + drumH * 1.5, 0);
    // Jagged broken crown stone blocks
    addMesh(g, new THREE.DodecahedronGeometry(radius * 0.55, 0), m.stone, 'RUIN_BROKEN_CREST_A', -radius * 0.32, stumpH + 0.06, 0.08);
    addMesh(g, new THREE.DodecahedronGeometry(radius * 0.42, 0), m.stone, 'RUIN_BROKEN_CREST_B', radius * 0.34, stumpH - 0.04, -0.10);
    // Crevice-anchored botanical fern fronds sprouting cleanly out of the masonry joint
    for (let f = 0; f < 5; f++) {
      const fa = (f / 5) * Math.PI * 2 + 0.4;
      addMesh(
        g,
        new THREE.ConeGeometry(0.11, 0.58, 4),
        m.foliage,
        `RUIN_CREVICE_FERN_${f}`,
        Math.cos(fa) * radius * 0.85,
        0.38,
        Math.sin(fa) * radius * 0.85,
        Math.sin(fa) * 0.55,
        fa,
        -Math.cos(fa) * 0.55
      );
    }
    return g;
  }

  if (order === 'filipino_bahay_torogan') {
    // Grounded adobe/coral-stone masonry sill (silong foundation) + mortised hardwood haligi post + flaring okir panolong wing-beams
    addMesh(g, new THREE.BoxGeometry(radius * 2.9, 0.28, radius * 2.9), m.stone, 'TOROGAN_CORAL_FOOTING', 0, 0.14, 0);
    addMesh(g, new THREE.CylinderGeometry(radius * 1.18, radius * 1.32, 0.44, 8), m.stone, 'TOROGAN_LIME_PEDESTAL', 0, 0.50, 0);
    addMesh(g, new THREE.CylinderGeometry(radius * 1.06, radius * 1.06, 0.12, 8), m.trim, 'TOROGAN_IRON_COLLAR', 0, 0.78, 0);
    const shaftH = Math.max(1.2, height - 1.30);
    addMesh(g, new THREE.CylinderGeometry(radius * 0.74, radius * 0.88, shaftH, 10), m.wood, 'TOROGAN_MOLAVE_HALIGI', 0, 0.84 + shaftH * 0.5, 0);
    const capY = 0.84 + shaftH;
    addMesh(g, new THREE.BoxGeometry(radius * 2.3, 0.20, radius * 2.3), m.wood, 'TOROGAN_GIRDER_SEAT', 0, capY + 0.10, 0);
    // Flaring okir carved panolong cantilever beams + capiz ventanilla lattice trim
    for (const sgn of [-1, 1]) {
      addMesh(g, new THREE.BoxGeometry(radius * 1.9, 0.22, 0.24), m.trim, `TOROGAN_PANOLONG_${sgn}`, sgn * radius * 1.25, capY + 0.12, 0, 0, 0, sgn * 0.22);
      addMesh(g, new THREE.OctahedronGeometry(radius * 0.24, 0), m.trim, `TOROGAN_OKIR_TIP_${sgn}`, sgn * radius * 2.15, capY + 0.34, 0);
    }
    return g;
  }

  if (order === 'african_dry_stone_chevron') {
    // Great Zimbabwe / Aksum dry-coursed granite tower & Lalibela relief frieze
    addMesh(g, new THREE.CylinderGeometry(radius * 1.48, radius * 1.62, 0.34, 12), m.stone, 'ZIMBABWE_BASAL_COURSE', 0, 0.17, 0);
    const courses = 5;
    const cH = (height - 0.86) / courses;
    for (let c = 0; c < courses; c++) {
      const r0 = radius * (1.36 - c * 0.10);
      const r1 = radius * (1.28 - c * 0.10);
      const cy = 0.34 + c * cH + cH * 0.5;
      addMesh(g, new THREE.CylinderGeometry(r1, r0, cH * 0.94, 12), m.stone, `ZIMBABWE_COURSE_${c}`, 0, cy, 0);
      if (c === 3) {
        // Chevron granite & hammered electrum frieze ring
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          addMesh(g, new THREE.BoxGeometry(0.18, 0.22, 0.14), m.trim, `ZIMBABWE_CHEVRON_${k}`, Math.cos(ang) * r0 * 0.98, cy, Math.sin(ang) * r0 * 0.98, 0, -ang, 0.42);
        }
      }
    }
    addMesh(g, new THREE.CylinderGeometry(radius * 0.96, radius * 0.86, 0.28, 12), m.trim, 'ZIMBABWE_SOAPSTONE_CROWN', 0, height - 0.36, 0);
    addMesh(g, new THREE.OctahedronGeometry(radius * 0.34, 0), m.stone, 'ZIMBABWE_BIRD_FINIAL', 0, height - 0.08, 0);
    return g;
  }

  // Default: 'gothic_compound_pier' — Stepped plinth, clustered 4-colonnette bundle around core pier, astragal collar, foliate capital & abacus
  addMesh(g, new THREE.BoxGeometry(radius * 2.95, 0.24, radius * 2.95), m.stone, 'GOTHIC_PLINTH_LOW', 0, 0.12, 0);
  addMesh(g, new THREE.BoxGeometry(radius * 2.45, 0.24, radius * 2.45), m.stone, 'GOTHIC_PLINTH_UPPER', 0, 0.36, 0);
  addMesh(g, new THREE.CylinderGeometry(radius * 1.12, radius * 1.28, 0.22, 12), m.trim, 'GOTHIC_ATTIC_BASE', 0, 0.59, 0);

  const shaftH = Math.max(1.2, height - 1.38);
  const shaftY = 0.70 + shaftH * 0.5;
  addMesh(g, new THREE.CylinderGeometry(radius * 0.82, radius * 0.88, shaftH, 12), m.stone, 'GOTHIC_CORE_DRUM', 0, shaftY, 0);

  // 4 engaged clustered colonnette shafts carrying structural ribs cleanly up to the capital
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) * 0.5;
    addMesh(
      g,
      new THREE.CylinderGeometry(radius * 0.26, radius * 0.29, shaftH, 8),
      m.stone,
      `GOTHIC_COLONNETTE_${i}`,
      Math.cos(a) * radius * 0.80,
      shaftY,
      Math.sin(a) * radius * 0.80
    );
  }
  // Mid-shaft bronze annulet ring & upper necking astragal collar
  addMesh(g, new THREE.TorusGeometry(radius * 1.02, 0.055, 6, 16), m.trim, 'GOTHIC_ANNULET_RING', 0, 0.70 + shaftH * 0.52, 0, Math.PI * 0.5, 0, 0);
  addMesh(g, new THREE.TorusGeometry(radius * 0.98, 0.06, 6, 16), m.trim, 'GOTHIC_ASTRAGAL_RING', 0, 0.70 + shaftH, 0, Math.PI * 0.5, 0, 0);

  // Flared carved bell capital + chamfered square abacus load-pad (unified stone cap matches Dougong column seat)
  const capY = 0.70 + shaftH;
  addMesh(g, new THREE.CylinderGeometry(radius * 1.34, radius * 0.94, 0.38, 12), m.stone, 'GOTHIC_BELL_CAPITAL', 0, capY + 0.20, 0);
  addMesh(g, new THREE.BoxGeometry(radius * 2.55, 0.09, radius * 2.55), m.trim, 'GOTHIC_ABACUS_TRIM', 0, capY + 0.39, 0);
  addMesh(g, new THREE.BoxGeometry(radius * 2.85, 0.22, radius * 2.85), m.stone, 'GOTHIC_ABACUS_PAD', 0, capY + 0.52, 0);
  return g;
}

/**
 * Builds a true load-bearing curved Gothic masonry flying buttress with grounded outer pier,
 * tapered stone voussoir flyer arch, spandrel colonnette struts, and pitched stone coping.
 * Replaces awkward floating diagonal planks with authentic cathedral structural engineering.
 */
export function buildEngineeredArchedButtress(opts = {}) {
  const m = defaultMaterials(opts.materials);
  const side = opts.side === -1 ? -1 : 1; // -1 = left of nave, +1 = right of nave
  const spanX = Math.max(2.2, Number(opts.spanX) || 3.4);
  const pierHeight = Math.max(3.6, Number(opts.pierHeight) || 6.4);
  const archSpringY = Math.max(2.0, Number(opts.archSpringY) || 3.3);
  const archCrownY = Math.max(archSpringY + 1.0, Number(opts.archCrownY) || 5.4);
  const g = new THREE.Group();
  g.name = `ENG_ARCHED_BUTTRESS_${side < 0 ? 'L' : 'R'}`;

  // 1. Grounded massive stepped outer buttress pier (strictly anchored at y = 0!)
  addMesh(g, new THREE.BoxGeometry(1.38, 0.42, 1.38), m.stone, 'BUTTRESS_FOOTING', 0, 0.21, 0);
  addMesh(g, new THREE.BoxGeometry(1.10, pierHeight * 0.58, 1.10), m.stone, 'BUTTRESS_LOWER_PIER', 0, 0.42 + pierHeight * 0.29, 0);
  addMesh(g, new THREE.BoxGeometry(1.22, 0.16, 1.22), m.trim, 'BUTTRESS_WEATHER_LEDGE', 0, 0.42 + pierHeight * 0.58, 0);
  addMesh(g, new THREE.BoxGeometry(0.86, pierHeight * 0.36, 0.86), m.stone, 'BUTTRESS_UPPER_PIER', 0, 0.42 + pierHeight * 0.76, 0);
  // Steep gothic stone pinnacle crowning the outer pier to add stabilizing dead-load
  addMesh(g, new THREE.ConeGeometry(0.54, 1.35, 4), m.trim, 'BUTTRESS_PINNACLE', 0, 0.42 + pierHeight * 0.94 + 0.65, 0, 0, Math.PI * 0.25, 0);

  // 2. Curved masonry voussoir flyer arch spanning inward toward the cathedral wall (-side direction)
  const dirIn = -side;
  const segments = 9;
  for (let i = 0; i < segments; i++) {
    const u0 = i / segments;
    const u1 = (i + 1) / segments;
    const um = (u0 + u1) * 0.5;
    // Quarter-elliptic compression load curve rising smoothly from outer pier to nave clerestory wall
    const px = dirIn * (0.38 + um * spanX);
    const py = archSpringY + Math.sin(um * Math.PI * 0.52) * (archCrownY - archSpringY);
    const nx = dirIn * (0.38 + u1 * spanX);
    const ny = archSpringY + Math.sin(u1 * Math.PI * 0.52) * (archCrownY - archSpringY);
    const bx = dirIn * (0.38 + u0 * spanX);
    const by = archSpringY + Math.sin(u0 * Math.PI * 0.52) * (archCrownY - archSpringY);
    const segLen = Math.hypot(nx - bx, ny - by) * 1.08;
    const slope = Math.atan2(ny - by, nx - bx);

    // Voussoir arch block
    addMesh(g, new THREE.BoxGeometry(segLen, 0.42, 0.52), m.stone, `FLYER_VOUSSOIR_${i}`, px, py, 0, 0, 0, slope);
    // Molded bronze/gold drip-trim extrados along upper arch spine
    addMesh(g, new THREE.BoxGeometry(segLen * 1.02, 0.11, 0.58), m.trim, `FLYER_COPING_${i}`, px, py + 0.24, 0, 0, 0, slope);

    // Vertical load-transferring spandrel colonnettes between lower arch and upper cornice rail
    if (i === 2 || i === 5 || i === 7) {
      const topY = archCrownY + 0.22;
      const strutH = Math.max(0.32, topY - (py + 0.18));
      addMesh(g, new THREE.CylinderGeometry(0.09, 0.10, strutH, 6), m.stone, `FLYER_SPANDREL_COL_${i}`, px, py + 0.18 + strutH * 0.5, 0);
    }
  }

  // 3. Horizontal upper stone cornice tie-beam linking outer pier crown to inner clerestory wall
  addMesh(g, new THREE.BoxGeometry(spanX + 0.5, 0.22, 0.56), m.stone, 'FLYER_TOP_CORNICE', dirIn * (0.35 + spanX * 0.5), archCrownY + 0.24, 0);
  addMesh(g, new THREE.BoxGeometry(spanX + 0.54, 0.08, 0.62), m.trim, 'FLYER_TOP_TRIM', dirIn * (0.35 + spanX * 0.5), archCrownY + 0.37, 0);

  return g;
}

/**
 * Builds an engineered recessed ceramic mosaic runner framed by carved ashlar stone curbs
 * and flush beveled bronze drainage/threshold bars — zero floating floor mats!
 */
export function buildRecessedCeramicChannel(opts = {}) {
  const m = defaultMaterials(opts.materials);
  const width = Math.max(1.2, Number(opts.width) || 3.4);
  const length = Math.max(2.0, Number(opts.length) || 7.2);
  const g = new THREE.Group();
  g.name = 'ENG_RECESSED_CERAMIC_CHANNEL';

  // Sunken mortar/ceramic bed seated directly at floor surface (y = 0.00..0.06)
  addMesh(g, new THREE.BoxGeometry(width - 0.56, 0.05, length), m.ceramic, 'CERAMIC_MOSAIC_BED', 0, 0.025, 0);

  // Carved bevel ashlar stone curbs framing Left and Right edges of the ceramic channel
  const curbBlocks = Math.max(4, Math.round(length / 1.15));
  const blockLen = length / curbBlocks;
  for (let i = 0; i < curbBlocks; i++) {
    const cz = -length * 0.5 + (i + 0.5) * blockLen;
    for (const side of [-1, 1]) {
      addMesh(g, new THREE.BoxGeometry(0.32, 0.13, blockLen * 0.94), m.stone, `CHANNEL_CURB_${side}_${i}`, side * (width * 0.5 - 0.14), 0.065, cz);
      addMesh(g, new THREE.BoxGeometry(0.08, 0.15, blockLen * 0.96), m.trim, `CHANNEL_BRASS_LIP_${side}_${i}`, side * (width * 0.5 - 0.30), 0.075, cz);
    }
  }

  // Periodic recessed bronze threshold / drainage cross-bars breaking long flat surfaces
  const crossBars = Math.max(2, Math.floor(length / 2.2));
  for (let b = 0; b < crossBars; b++) {
    const bz = -length * 0.36 + (b / Math.max(1, crossBars - 1)) * (length * 0.72);
    addMesh(g, new THREE.BoxGeometry(width - 0.56, 0.065, 0.12), m.trim, `CHANNEL_THRESHOLD_BAR_${b}`, 0, 0.032, bz);
  }
  return g;
}

/**
 * Builds a grounded carved stone planter bed with ashlar curb walls, dark soil basin,
 * and multi-tiered arched botanical fern fronds + blossoms.
 * Replaces flat floating green floor stickers completely!
 */
export function buildStonePlanterBed(opts = {}) {
  const m = defaultMaterials(opts.materials);
  const w = Math.max(0.8, Number(opts.width) || 1.45);
  const d = Math.max(0.7, Number(opts.depth) || 1.15);
  const seed = Number(opts.seed) || 1.0;
  const g = new THREE.Group();
  g.name = 'ENG_STONE_PLANTER_BED';

  // 4 interlocked carved stone curb walls forming a real grounded planter basin (y = 0..0.28)
  addMesh(g, new THREE.BoxGeometry(w, 0.26, 0.16), m.stone, 'PLANTER_CURB_N', 0, 0.13, -d * 0.5 + 0.08);
  addMesh(g, new THREE.BoxGeometry(w, 0.26, 0.16), m.stone, 'PLANTER_CURB_S', 0, 0.13, d * 0.5 - 0.08);
  addMesh(g, new THREE.BoxGeometry(0.16, 0.26, d - 0.24), m.stone, 'PLANTER_CURB_W', -w * 0.5 + 0.08, 0.13, 0);
  addMesh(g, new THREE.BoxGeometry(0.16, 0.26, d - 0.24), m.stone, 'PLANTER_CURB_E', w * 0.5 - 0.08, 0.13, 0);
  // Subtle bronze corner rivets/caps
  addMesh(g, new THREE.BoxGeometry(w + 0.05, 0.05, d + 0.05), m.trim, 'PLANTER_COPING_LIP', 0, 0.27, 0);
  // Recessed dark loam soil bed
  addMesh(g, new THREE.BoxGeometry(w - 0.28, 0.18, d - 0.28), m.soil, 'PLANTER_SOIL_BED', 0, 0.11, 0);

  // Layered arched botanical fern fronds sprouting organically from the soil bed (optional when rich alpha-cutout beds are supplied)
  if (opts.includeDefaultFerns !== false) {
    const frondCount = 9;
    for (let i = 0; i < frondCount; i++) {
      const a = (i / frondCount) * Math.PI * 2 + seed * 0.7;
      const rad = (0.12 + (i % 3) * 0.11) * Math.min(w, d);
      const frondH = 0.42 + (i % 4) * 0.12;
      const tilt = 0.32 + (i % 3) * 0.18;
      addMesh(
        g,
        new THREE.ConeGeometry(0.11, frondH, 4),
        m.foliage,
        `PLANTER_FERN_${i}`,
        Math.cos(a) * rad,
        0.20 + frondH * 0.38,
        Math.sin(a) * rad,
        Math.sin(a) * tilt,
        a,
        -Math.cos(a) * tilt
      );
    }
    // Delicate nocturnal alpine blooms nestled among the ferns
    for (let b = 0; b < 3; b++) {
      const ba = b * 2.1 + seed;
      addMesh(
        g,
        new THREE.OctahedronGeometry(0.065, 0),
        m.blossom,
        `PLANTER_BLOOM_${b}`,
        Math.cos(ba) * w * 0.18,
        0.46 + (b % 2) * 0.08,
        Math.sin(ba) * d * 0.18
      );
    }
  }
  return g;
}

/**
 * Builds a human-proportioned waist/chest-height ritual fire brazier seated structurally on a
 * stepped stone pier pedestal (replaces oversized braziers that dwarfed Happi).
 */
export function buildProportionedRitualBrazier(opts = {}) {
  const m = defaultMaterials(opts.materials);
  const g = new THREE.Group();
  g.name = 'ENG_PROPORTIONED_BRAZIER';

  // Grounded stepped stone pier pedestal (y = 0..0.52)
  addMesh(g, new THREE.BoxGeometry(0.96, 0.18, 0.96), m.stone, 'BRAZIER_STONE_FOOT', 0, 0.09, 0);
  addMesh(g, new THREE.BoxGeometry(0.76, 0.34, 0.76), m.stone, 'BRAZIER_STONE_DADO', 0, 0.35, 0);
  addMesh(g, new THREE.BoxGeometry(0.84, 0.08, 0.84), m.trim, 'BRAZIER_STONE_CAP', 0, 0.56, 0);

  // Forged iron & bronze tripod fire basin (y = 0.60..1.18 — true human waist/chest height!)
  addMesh(g, new THREE.CylinderGeometry(0.24, 0.32, 0.24, 8), m.iron, 'BRAZIER_STEM', 0, 0.72, 0);
  addMesh(g, new THREE.CylinderGeometry(0.46, 0.26, 0.28, 12), m.iron, 'BRAZIER_BOWL', 0, 0.96, 0);
  addMesh(g, new THREE.TorusGeometry(0.46, 0.045, 6, 16), m.trim, 'BRAZIER_GOLD_RIM', 0, 1.10, 0, Math.PI * 0.5, 0, 0);
  // 4 forged corner prongs around the rim
  for (let p = 0; p < 4; p++) {
    const pa = p * Math.PI * 0.5 + Math.PI * 0.25;
    addMesh(g, new THREE.ConeGeometry(0.045, 0.16, 4), m.iron, `BRAZIER_PRONG_${p}`, Math.cos(pa) * 0.44, 1.18, Math.sin(pa) * 0.44);
  }
  // Glowing charred charcoal bed seated inside the bowl (never a flat bright yellow disc!)
  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x2a100c,
    emissive: 0xc2380c,
    emissiveIntensity: 0.72,
    roughness: 0.94,
    metalness: 0.08,
  });
  addMesh(g, new THREE.CylinderGeometry(0.36, 0.28, 0.08, 10), coalMat, 'BRAZIER_COAL_BED', 0, 1.06, 0);
  return { group: g, flameAnchorY: 1.10 };
}

/**
 * Builds a load-bearing carved timber & stone entablature cross-beam spanning cleanly between piers.
 */
export function buildCrossBeamPurlinArcade(opts = {}) {
  const m = defaultMaterials(opts.materials);
  const span = Math.max(2.0, Number(opts.span) || 6.0);
  const g = new THREE.Group();
  g.name = 'ENG_CROSS_BEAM_PURLIN';

  addMesh(g, new THREE.BoxGeometry(span, 0.32, 0.44), m.wood, 'PURLIN_MAIN_BEAM', 0, 0.16, 0);
  addMesh(g, new THREE.BoxGeometry(span + 0.18, 0.14, 0.56), m.stone, 'PURLIN_CORNICE_SLAB', 0, 0.39, 0);
  addMesh(g, new THREE.BoxGeometry(span + 0.22, 0.07, 0.60), m.trim, 'PURLIN_GOLD_FILLET', 0, 0.49, 0);
  // Underside corbel brackets at each end
  for (const s of [-1, 1]) {
    addMesh(g, new THREE.BoxGeometry(0.46, 0.22, 0.34), m.trim, `PURLIN_CORBEL_${s}`, s * (span * 0.44), -0.06, 0);
  }
  return g;
}

/**
 * M8 Biome Material-Purity Contract:
 * Prevents "style soup" and ecological contradictions by declaring which structural materials,
 * pillar orders, and flora/water cues belong in each Citadel biome—plus the explicit
 * trade/relic exception when a foreign material appears deliberately (e.g. an imported bronze clamp).
 */
export const BIOME_MATERIAL_PURITY_RULES = Object.freeze({
  obsidian_courtyard: Object.freeze({
    biomeId: 'obsidian_courtyard',
    allowedMaterials: Object.freeze(['twilight_slate', 'honey_limestone', 'spirit_cedar_timber', 'verdigris_copper', 'wootz_forged_iron', 'antique_tumbaga_gold', 'sanctuary_velvet_moss', 'cerulean_glazed_ceramic', 'crimson_jacquard_tapestry', 'gaudi_stained_crystal']),
    forbiddenMaterials: Object.freeze(['molten_slag', 'raw_desert_sandstone', 'vacuum_star_ice']),
    pillarOrders: Object.freeze(['gothic_compound_pier', 'xianxia_dougong_column']),
    allowsFoliage: true,
    tradeException: 'Bronze ding-alloy clamps and glazed cerulean runner tiles imported via the Citadel aqueduct guild.',
    ecologyRule: 'Rain-dampened alpine courtyard: moss, ferns, and moonblossoms thrive only in mortar seams and carved planter beds.',
  }),
  amber_catacombs: Object.freeze({
    biomeId: 'amber_catacombs',
    allowedMaterials: Object.freeze(['shona_chevron_granite', 'lalibela_red_tuff', 'honey_limestone', 'antique_tumbaga_gold', 'nubian_electrum', 'amber_resin_wax', 'weathered_iron']),
    forbiddenMaterials: Object.freeze(['sanctuary_velvet_moss', 'emerald_canopy_foliage', 'spirit_bamboo', 'molten_slag']),
    pillarOrders: Object.freeze(['inca_corbelled_monolith', 'weathered_ruin_stump']),
    allowsFoliage: false,
    tradeException: 'Occasional Song-glazed celadon basin relics carried in from the outer aqueduct cistern.',
    ecologyRule: 'Arid subterranean dry-stone reliquary: zero emerald foliage, zero damp moss carpets; dust, amber resin, and ochre light shafts only.',
  }),
  sunken_foundry: Object.freeze({
    biomeId: 'sunken_foundry',
    allowedMaterials: Object.freeze(['coricancha_polygonal_basalt', 'wootz_forged_iron', 'antique_tumbaga_gold', 'molten_slag', 'twilight_slate', 'verdigris_copper']),
    forbiddenMaterials: Object.freeze(['sanctuary_velvet_moss', 'emerald_canopy_foliage', 'spirit_bamboo', 'raw_desert_sandstone']),
    pillarOrders: Object.freeze(['inca_corbelled_monolith', 'scifi_conduit_pylon']),
    allowsFoliage: false,
    tradeException: 'Brine-quenched timber handles and copper seals kept strictly inside sealed water-lock alcoves.',
    ecologyRule: 'Thermal volcanic smelter: radiant slag channels replace soil beds; no forest flora survives crucible heat.',
  }),
  briar_abyss: Object.freeze({
    biomeId: 'briar_abyss',
    allowedMaterials: Object.freeze(['root_bound_jade_slate', 'soapstone_monolith', 'spirit_bamboo', 'sanctuary_velvet_moss', 'verdigris_copper', 'cerulean_glazed_ceramic', 'spirit_cedar_timber']),
    forbiddenMaterials: Object.freeze(['molten_slag', 'raw_desert_sandstone', 'vacuum_star_ice']),
    pillarOrders: Object.freeze(['weathered_ruin_stump', 'wuxia_pavilion_post']),
    allowsFoliage: true,
    tradeException: 'Corroded iron spearheads and wax-sealed bronze shrines abandoned by retreating aqueduct guards.',
    ecologyRule: 'Hyper-humid flooded karst ravine: banyan strangler roots, velvet moss, lotus slate, and mist-fed bamboo thrive across masonry.',
  }),
  astral_sanctum: Object.freeze({
    biomeId: 'astral_sanctum',
    allowedMaterials: Object.freeze(['veined_sanctuary_marble', 'twilight_slate', 'antique_tumbaga_gold', 'gaudi_stained_crystal', 'vacuum_star_ice', 'mirror_conduit_fire']),
    forbiddenMaterials: Object.freeze(['sanctuary_velvet_moss', 'emerald_canopy_foliage', 'spirit_bamboo', 'raw_desert_sandstone', 'molten_slag']),
    pillarOrders: Object.freeze(['scifi_conduit_pylon', 'xianxia_dougong_column']),
    allowsFoliage: false,
    tradeException: 'Lacquered ritual scroll racks and carved cedar astrolabe cases preserved in dry observatory vaults.',
    ecologyRule: 'High-altitude sky observatory: zero soil foliage; only star-dust, midnight marble, and crystalline frost arcs.',
  }),
});

/**
 * Validates a list of material identifiers against a biome's purity rules.
 * Returns { ok, biomeId, violations, allowsFoliage, tradeException }.
 */
export function validateBiomeMaterialPurity(biomeId = 'obsidian_courtyard', materials = []) {
  const rule = BIOME_MATERIAL_PURITY_RULES[biomeId];
  if (!rule) {
    return {
      ok: false,
      biomeId: String(biomeId || ''),
      violations: [`unknown_biome:${String(biomeId || '')}`],
      allowsFoliage: false,
      tradeException: '',
    };
  }
  const forbiddenSet = new Set(rule.forbiddenMaterials);
  const violations = [];
  for (const raw of Array.isArray(materials) ? materials : []) {
    const mat = String(raw || '').trim();
    if (!mat) continue;
    if (forbiddenSet.has(mat)) {
      violations.push(mat);
    }
  }
  return {
    ok: violations.length === 0,
    biomeId: rule.biomeId,
    violations,
    allowsFoliage: rule.allowsFoliage,
    tradeException: rule.tradeException,
  };
}

