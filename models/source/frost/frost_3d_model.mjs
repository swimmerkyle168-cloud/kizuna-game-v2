/**
 * KIZUNA Source-Faithful Rigged 3D Model — Frost, Ice Sovereign
 * Shared ESM module used identically by:
 *   1. Node.js GLB/GLTF exporter & 6-direction multi-pass orthographic renderer
 *   2. Interactive WebGL2 Calibration Sandbox (/FROST_3D_CALIBRATION_SANDBOX.html)
 *
 * Coordinate convention:
 *   - Right-handed Y-up: +Y up (0.00 = ground plane, ~2.04 = crown apex)
 *   - +Z = character forward (face/chest/split-dress front)
 *   - +X = character left (viewer right when facing front), -X = character right
 *   - All meshes carry explicit `userData.materialId`, `userData.semanticId`,
 *     `userData.baseColorHex`, `userData.emissiveHex`, `userData.emissiveStrength`
 */

import * as THREE from 'three';

/* ============================================================================
 * 1. MATERIAL & SEMANTIC ID REGISTRIES (Flat, anti-alias-free authoritative IDs)
 * ============================================================================ */

export const MATERIAL_PALETTE = {
  skin:             { id: 1,  baseHex: '#d9d6ec', idColor: '#f5b8a8', roughness: 0.58, metalness: 0.04, glyphProfile: 'skin' },
  face:             { id: 2,  baseHex: '#e2dff4', idColor: '#ff7aa2', roughness: 0.52, metalness: 0.05, glyphProfile: 'face' },
  hair:             { id: 3,  baseHex: '#d8b77e', idColor: '#facc15', roughness: 0.48, metalness: 0.08, glyphProfile: 'hair' },
  cloth_primary:    { id: 4,  baseHex: '#1b47b8', idColor: '#2563eb', roughness: 0.72, metalness: 0.06, glyphProfile: 'cloth' },
  cloth_deep:       { id: 5,  baseHex: '#122668', idColor: '#1e40af', roughness: 0.78, metalness: 0.05, glyphProfile: 'cloth' },
  cloth_trim:       { id: 6,  baseHex: '#d8eeff', idColor: '#e2e8f0', roughness: 0.45, metalness: 0.18, glyphProfile: 'trim' },
  armour_primary:   { id: 7,  baseHex: '#1685d8', idColor: '#0284c7', roughness: 0.30, metalness: 0.62, glyphProfile: 'armour' },
  armour_secondary: { id: 8,  baseHex: '#4f3b35', idColor: '#78350f', roughness: 0.40, metalness: 0.58, glyphProfile: 'armour' },
  gold:             { id: 9,  baseHex: '#e8aa2e', idColor: '#f59e0b', roughness: 0.22, metalness: 0.90, glyphProfile: 'metal' },
  crystal:          { id: 10, baseHex: '#56c2ff', idColor: '#38bdf8', roughness: 0.14, metalness: 0.22, glyphProfile: 'crystal' },
  ice:              { id: 11, baseHex: '#84d8ff', idColor: '#67e8f9', roughness: 0.18, metalness: 0.12, glyphProfile: 'crystal' },
  weapon:           { id: 12, baseHex: '#6e7e98', idColor: '#94a3b8', roughness: 0.28, metalness: 0.82, glyphProfile: 'metal' },
  floating_focus:   { id: 13, baseHex: '#7ce2ff', idColor: '#22d3ee', roughness: 0.10, metalness: 0.25, glyphProfile: 'crystal' },
  energy_source:    { id: 14, baseHex: '#9cf0ff', idColor: '#00f5d4', roughness: 0.08, metalness: 0.15, glyphProfile: 'emissive' },
  emissive_channel: { id: 15, baseHex: '#eefcff', idColor: '#ffffff', roughness: 0.05, metalness: 0.05, glyphProfile: 'emissive' }
};

export const SEMANTIC_REGIONS = {
  crown:          { id: 1,  color: '#fbbf24', label: 'Crown' },
  head:           { id: 2,  color: '#c084fc', label: 'Head' },
  face:           { id: 3,  color: '#f472b6', label: 'Face & Eyes' },
  hair:           { id: 4,  color: '#fde047', label: 'Hair Cascade' },
  shoulders:      { id: 5,  color: '#38bdf8', label: 'Pauldrons & Collar' },
  torso:          { id: 6,  color: '#34d399', label: 'Corset Torso' },
  chest_core:     { id: 7,  color: '#2dd4bf', label: 'Chest Cryo Core' },
  left_arm:       { id: 8,  color: '#60a5fa', label: 'Left Arm' },
  left_hand:      { id: 9,  color: '#93c5fd', label: 'Left Hand' },
  scepter:        { id: 10, color: '#f59e0b', label: 'Frost Scepter' },
  right_arm:      { id: 11, color: '#fb923c', label: 'Right Casting Arm' },
  right_hand:     { id: 12, color: '#fdba74', label: 'Right Casting Hand' },
  floating_shard: { id: 13, color: '#ffffff', label: 'Floating Crystal Shard' },
  waist_trim:     { id: 14, color: '#e2e8f0', label: 'Waist Sash & Trim' },
  lower_gown:     { id: 15, color: '#818cf8', label: 'Split Lower Gown' },
  legs:           { id: 16, color: '#fda4af', label: 'Thighs & Calves' },
  feet:           { id: 17, color: '#4ade80', label: 'Bare Feet & Ground' },
  ice_cape:       { id: 18, color: '#67e8f9', label: 'Ice Crystal Mantle' },
  projectile:     { id: 19, color: '#00f5ff', label: 'Frost Bolt Projectile' }
};

/* ============================================================================
 * 2. LOCKED 6-DIRECTION ORTHOGRAPHIC CAMERA CONTRACT
 * ============================================================================ */

export const CAMERA_CONTRACT = {
  projection: 'ORTHOGRAPHIC',
  elevation_deg: 18,
  ortho_half_height: 1.24,
  ortho_half_width: 1.24,
  target: [0, 1.02, 0],
  distance: 6.5,
  floor_plane_y: 0.0,
  ascii_grid: { cols: 128, rows: 74, cellW: 8, cellH: 14 },
  render_resolution: { width: 256, height: 256 },
  sev_height_ratio: 1.52,
  directions: {
    EAST:      { azimuth_deg: 72,   label: 'East (Canonical Right 3/4)', mirrored: false },
    WEST:      { azimuth_deg: -72,  label: 'West (Native Left 3/4)',     mirrored: false },
    SOUTHEAST: { azimuth_deg: 28,   label: 'Southeast (Front-Right 3/4)', mirrored: false },
    SOUTHWEST: { azimuth_deg: -28,  label: 'Southwest (Front-Left 3/4)',  mirrored: false },
    NORTHEAST: { azimuth_deg: 138,  label: 'Northeast (Rear-Right 3/4)',  mirrored: false },
    NORTHWEST: { azimuth_deg: -138, label: 'Northwest (Rear-Left 3/4)',   mirrored: false }
  }
};

export function createLockedOrthographicCamera(directionKey = 'SOUTHEAST', aspect = 1.0) {
  const dir = CAMERA_CONTRACT.directions[directionKey] || CAMERA_CONTRACT.directions.SOUTHEAST;
  const hh = CAMERA_CONTRACT.ortho_half_height;
  const hw = hh * aspect;
  const cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, 0.1, 30);
  const az = THREE.MathUtils.degToRad(dir.azimuth_deg);
  const el = THREE.MathUtils.degToRad(CAMERA_CONTRACT.elevation_deg);
  const d = CAMERA_CONTRACT.distance;
  const tx = CAMERA_CONTRACT.target[0];
  const ty = CAMERA_CONTRACT.target[1];
  const tz = CAMERA_CONTRACT.target[2];
  cam.position.set(
    tx + Math.sin(az) * Math.cos(el) * d,
    ty + Math.sin(el) * d,
    tz + Math.cos(az) * Math.cos(el) * d
  );
  cam.lookAt(tx, ty, tz);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

/* ============================================================================
 * 3. HELPER GEOMETRY BUILDERS (Sculpted Stylized Forms — Zero Raw Primitives)
 * ============================================================================ */

function makeStandardMaterial(materialId, emissiveStrength = 0) {
  const spec = MATERIAL_PALETTE[materialId] || MATERIAL_PALETTE.cloth_primary;
  const isIce = materialId === 'ice' || materialId === 'crystal' || materialId === 'floating_focus';
  return new THREE.MeshStandardMaterial({
    name: `mat_${materialId}`,
    color: new THREE.Color(spec.baseHex),
    roughness: spec.roughness,
    metalness: spec.metalness,
    emissive: new THREE.Color(emissiveStrength > 0 ? spec.baseHex : '#000000'),
    emissiveIntensity: emissiveStrength,
    transparent: isIce && materialId === 'ice',
    opacity: materialId === 'ice' ? 0.88 : 1.0,
    side: THREE.DoubleSide
  });
}

function makePartMesh(geometry, materialId, semanticId, name, opts = {}) {
  const mat = makeStandardMaterial(materialId, opts.emissiveStrength || 0);
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = name;
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = opts.receiveShadow !== false;
  mesh.userData = {
    materialId,
    materialNumericId: MATERIAL_PALETTE[materialId]?.id || 1,
    semanticId,
    semanticNumericId: SEMANTIC_REGIONS[semanticId]?.id || 1,
    baseColorHex: opts.overrideColor || MATERIAL_PALETTE[materialId]?.baseHex || '#88aacc',
    emissiveStrength: opts.emissiveStrength || 0,
    isEnergyConduit: !!opts.isEnergyConduit,
    isProjectile: !!opts.isProjectile
  };
  if (opts.overrideColor) {
    mat.color.set(opts.overrideColor);
  }
  return mesh;
}

function createTaperedLimbGeo(rTop, rMid, rBot, length, radialSegs = 12) {
  const pts = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(rBot, 0.02 * length),
    new THREE.Vector2(rBot * 1.08, 0.25 * length),
    new THREE.Vector2(rMid, 0.56 * length),
    new THREE.Vector2(rTop * 1.04, 0.86 * length),
    new THREE.Vector2(rTop * 0.82, 0.98 * length),
    new THREE.Vector2(0.002, length)
  ];
  const g = new THREE.LatheGeometry(pts, radialSegs);
  // Shift so top is at y=0 and limb extends down to y=-length
  g.translate(0, -length, 0);
  g.computeVertexNormals();
  return g;
}

function createCrystalSpireGeo(radius, height, sides = 5, asymmetry = 0.08) {
  const geo = new THREE.BufferGeometry();
  const verts = [];
  const baseY = 0;
  const midY = height * 0.34;
  const tipY = height;
  const tipX = radius * asymmetry;

  const ringBase = [];
  const ringMid = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const rScale = 0.88 + 0.22 * Math.sin(i * 2.1);
    ringBase.push([Math.cos(a) * radius * 0.72 * rScale, baseY, Math.sin(a) * radius * 0.72 * rScale]);
    ringMid.push([Math.cos(a + 0.14) * radius * rScale, midY, Math.sin(a + 0.14) * radius * rScale]);
  }
  const bottomCenter = [0, -height * 0.14, 0];
  const tip = [tipX, tipY, 0];

  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    // Bottom cap
    verts.push(...bottomCenter, ...ringBase[j], ...ringBase[i]);
    // Lower shaft
    verts.push(...ringBase[i], ...ringBase[j], ...ringMid[j]);
    verts.push(...ringBase[i], ...ringMid[j], ...ringMid[i]);
    // Upper faceted spire
    verts.push(...ringMid[i], ...ringMid[j], ...tip);
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

function createSkirtPanelGeo(topWidth, botWidth, height, curveZ, flareX, segsY = 10, segsX = 6) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segsY; iy++) {
    const v = iy / segsY; // 0 = waist, 1 = hem
    const y = -v * height;
    const w = THREE.MathUtils.lerp(topWidth, botWidth, Math.pow(v, 0.88));
    const zArc = Math.sin(v * Math.PI * 0.72) * curveZ + v * v * flareX;
    for (let ix = 0; ix <= segsX; ix++) {
      const u = ix / segsX;
      const xLocal = (u - 0.5) * w;
      const pleat = Math.sin(u * Math.PI * 3) * (0.012 + 0.022 * v);
      const arch = Math.cos((u - 0.5) * Math.PI) * 0.055 * (1 - v * 0.3);
      positions.push(xLocal, y, zArc + arch + pleat);
      uvs.push(u, 1 - v);
    }
  }
  for (let iy = 0; iy < segsY; iy++) {
    for (let ix = 0; ix < segsX; ix++) {
      const a = iy * (segsX + 1) + ix;
      const b = a + 1;
      const c = a + (segsX + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createExtrudedFiligreeBlade(points2D, depth = 0.018) {
  const shape = new THREE.Shape();
  shape.moveTo(points2D[0][0], points2D[0][1]);
  for (let i = 1; i < points2D.length; i++) {
    shape.lineTo(points2D[i][0], points2D[i][1]);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.35,
    bevelSize: depth * 0.35,
    bevelSegments: 2
  });
  g.translate(0, 0, -depth * 0.5);
  g.computeVertexNormals();
  return g;
}

/* ============================================================================
 * 4. BUILD COMPLETE RIGGED 3D FROST (Hierarchy + 36 Bones + 18 Sockets)
 * ============================================================================ */

export function buildFrost3DRig() {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'Frost_Ice_Sovereign_Root';

  const bones = {};
  const sockets = {};
  const meshes = [];
  const registerBone = (name, parent, pos = [0, 0, 0], rot = [0, 0, 0]) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(pos[0], pos[1], pos[2]);
    b.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(b);
    bones[name] = b;
    return b;
  };
  const registerSocket = (name, parent, pos = [0, 0, 0]) => {
    const s = new THREE.Object3D();
    s.name = `socket_${name}`;
    s.position.set(pos[0], pos[1], pos[2]);
    s.userData = { isSocket: true, socketName: name };
    parent.add(s);
    sockets[name] = s;
    return s;
  };
  const addMesh = (parent, mesh) => {
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  /* --- SKELETAL BONE HIERARCHY (Full Biped + Garment + Hair + Cape + Focus + Scepter) --- */
  const bRoot      = registerBone('root', rootGroup, [0, 0, 0]);
  const bPelvis    = registerBone('pelvis', bRoot, [0, 0.96, 0]);
  const bSpine1    = registerBone('spine_01', bPelvis, [0, 0.14, 0]);
  const bSpine2    = registerBone('spine_02', bSpine1, [0, 0.15, 0]);
  const bChest     = registerBone('chest', bSpine2, [0, 0.15, 0]);
  const bNeck      = registerBone('neck', bChest, [0, 0.10, 0.01]);
  const bHead      = registerBone('head', bNeck, [0, 0.09, 0.01]);
  const bCrown     = registerBone('crown_ctrl', bHead, [0, 0.14, 0]);

  // Hair cascade (3-bone chain sweeping left-back)
  const bHair1     = registerBone('hair_01', bHead, [0.06, 0.05, -0.09], [0.18, 0.12, 0.25]);
  const bHair2     = registerBone('hair_02', bHair1, [0.08, -0.22, -0.05], [0.12, 0.0, 0.18]);
  const bHair3     = registerBone('hair_03', bHair2, [0.06, -0.22, -0.04], [0.06, 0.0, 0.10]);

  // Shoulders & Arms (Character Left = +X holding Scepter; Character Right = -X raised casting arm)
  const bClavL     = registerBone('clavicle_L', bChest, [0.12, 0.04, 0]);
  const bUpperArmL = registerBone('upper_arm_L', bClavL, [0.11, -0.02, 0], [0.10, 0.08, 0.28]);
  const bForearmL  = registerBone('forearm_L', bUpperArmL, [0, -0.28, 0], [-0.46, 0.10, 0.12]);
  const bHandL     = registerBone('hand_L', bForearmL, [0, -0.25, 0], [0.18, 0, -0.10]);
  const bScepter   = registerBone('scepter_ctrl', bHandL, [0.03, -0.03, 0.05], [0.14, 0.0, -0.10]);

  const bClavR     = registerBone('clavicle_R', bChest, [-0.12, 0.04, 0]);
  const bUpperArmR = registerBone('upper_arm_R', bClavR, [-0.11, -0.02, 0], [-0.52, -0.18, -0.78]);
  const bForearmR  = registerBone('forearm_R', bUpperArmR, [0, -0.28, 0], [-0.88, -0.12, -0.28]);
  const bHandR     = registerBone('hand_R', bForearmR, [0, -0.25, 0], [-0.35, 0.15, 0.25]);

  // Floating Crystal Shard Focus (independent control tracked near right palm)
  const bShard     = registerBone('floating_focus_ctrl', bRoot, [-0.48, 1.56, 0.26]);

  // Legs & Feet (Complete Lower Body — Grounded / Split-Gown Visible)
  const bThighL    = registerBone('thigh_L', bPelvis, [0.095, -0.04, 0.01], [-0.08, 0.05, 0.04]);
  const bCalfL     = registerBone('calf_L', bThighL, [0, -0.42, 0], [0.10, 0, -0.02]);
  const bFootL     = registerBone('foot_L', bCalfL, [0, -0.42, 0], [-0.02, 0.04, 0]);
  const bToeL      = registerBone('toe_L', bFootL, [0, -0.05, 0.10]);

  const bThighR    = registerBone('thigh_R', bPelvis, [-0.095, -0.04, -0.02], [0.06, -0.04, -0.04]);
  const bCalfR     = registerBone('calf_R', bThighR, [0, -0.42, 0], [0.06, 0, 0.02]);
  const bFootR     = registerBone('foot_R', bCalfR, [0, -0.42, 0], [-0.08, -0.04, 0]);
  const bToeR      = registerBone('toe_R', bFootR, [0, -0.05, 0.10]);

  // 5-Chain Split Gown Garment Rig (Front L/R split panels, Side L/R drapes, Rear royal train)
  const bSkirtFL   = registerBone('skirt_front_L', bPelvis, [0.11, -0.02, 0.10], [-0.06, 0.26, 0.18]);
  const bSkirtFR   = registerBone('skirt_front_R', bPelvis, [-0.11, -0.02, 0.10], [-0.06, -0.26, -0.18]);
  const bSkirtSL   = registerBone('skirt_side_L', bPelvis, [0.16, -0.02, -0.01], [0.02, 1.32, 0.26]);
  const bSkirtSR   = registerBone('skirt_side_R', bPelvis, [-0.16, -0.02, -0.01], [0.02, -1.32, -0.26]);
  const bSkirtBack = registerBone('skirt_back', bPelvis, [0, -0.02, -0.13], [0.24, Math.PI, 0]);

  // 3-Chain Shimmering Ice-Crystal Mantle / Cape
  const bCapeL     = registerBone('cape_L', bChest, [0.16, 0.02, -0.11], [0.28, 0.24, 0.22]);
  const bCapeC     = registerBone('cape_C', bChest, [0, 0.01, -0.13], [0.34, 0, 0]);
  const bCapeR     = registerBone('cape_R', bChest, [-0.16, 0.02, -0.11], [0.28, -0.24, -0.22]);

  // Frost Bolt Projectile node (owned by Frost during Formation/Load, detaches at Release)
  const bProj      = registerBone('projectile_ctrl', bRoot, [-0.52, 1.56, 0.34]);

  /* --- 18 DYNAMIC SOCKETS (Attached directly to animated bones) --- */
  registerSocket('root',               bRoot,      [0, 0, 0]);
  registerSocket('ground_anchor',      bRoot,      [0, 0, 0]);
  registerSocket('shadow_anchor',      bRoot,      [0, 0.005, 0]);
  registerSocket('chest_core',         bChest,     [0, -0.06, 0.145]);
  registerSocket('head',               bHead,      [0, 0.05, 0]);
  registerSocket('eyes_emitter',       bHead,      [0, 0.03, 0.115]);
  registerSocket('shoulder_conduit',   bUpperArmR, [0, -0.04, 0.02]);
  registerSocket('forearm_conduit',    bForearmR,  [0, -0.12, 0.02]);
  registerSocket('left_hand',          bHandL,     [0, -0.04, 0.03]);
  registerSocket('right_hand',         bHandR,     [0, -0.05, 0.04]);
  registerSocket('weapon_grip',        bScepter,   [0, 0, 0]);
  registerSocket('weapon_tip',         bScepter,   [0, 1.06, 0]);
  registerSocket('floating_focus',     bShard,     [0, 0, 0]);
  registerSocket('spell_formation',    bHandR,     [0, -0.08, 0.12]);
  registerSocket('projectile_release', bShard,     [-0.08, 0.02, 0.14]);
  registerSocket('contact_point',      bProj,      [0, 0, 0.24]);
  registerSocket('left_foot_contact',  bToeL,      [0, -0.02, 0.03]);
  registerSocket('right_foot_contact', bToeR,      [0, -0.02, 0.03]);

  /* --- SCULPTED GEOMETRY ATTACHMENTS --- */

  // 1. PELVIS & WAIST SASH
  const pelvisGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, -0.08),
    new THREE.Vector2(0.155, -0.05),
    new THREE.Vector2(0.168, 0.02),
    new THREE.Vector2(0.135, 0.11),
    new THREE.Vector2(0.01, 0.13)
  ], 16);
  pelvisGeo.scale(1.06, 1.0, 0.78);
  addMesh(bPelvis, makePartMesh(pelvisGeo, 'cloth_deep', 'torso', 'frost_pelvis_corset'));

  // Ornate silver waist belt + V-peplum chevron
  const beltGeo = new THREE.TorusGeometry(0.142, 0.020, 8, 22);
  beltGeo.rotateX(Math.PI / 2);
  beltGeo.scale(1.08, 1.0, 0.80);
  const beltMesh = makePartMesh(beltGeo, 'cloth_trim', 'waist_trim', 'frost_waist_sash');
  beltMesh.position.set(0, 0.05, 0);
  addMesh(bPelvis, beltMesh);

  const beltBrooch = makePartMesh(createCrystalSpireGeo(0.032, 0.075, 4, 0), 'gold', 'waist_trim', 'frost_waist_clasp');
  beltBrooch.rotation.x = Math.PI;
  beltBrooch.position.set(0, 0.06, 0.13);
  addMesh(bPelvis, beltBrooch);

  // 2. FACETED CORSET BODICE & CHEST CRYO CORE
  const torsoGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, -0.04),
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.145, 0.12),
    new THREE.Vector2(0.175, 0.24),
    new THREE.Vector2(0.162, 0.34),
    new THREE.Vector2(0.105, 0.41),
    new THREE.Vector2(0.01, 0.42)
  ], 18);
  torsoGeo.scale(1.06, 1.0, 0.76);
  addMesh(bSpine1, makePartMesh(torsoGeo, 'cloth_deep', 'torso', 'frost_corset_bodice'));

  // Raised silver filigree bodice V-trim
  const vTrimL = makePartMesh(createExtrudedFiligreeBlade([[0, 0], [0.022, 0], [0.11, 0.22], [0.088, 0.23]], 0.016), 'cloth_trim', 'waist_trim', 'frost_bodice_trim_L');
  vTrimL.position.set(0.0, 0.04, 0.128);
  addMesh(bSpine1, vTrimL);
  const vTrimR = makePartMesh(createExtrudedFiligreeBlade([[0, 0], [-0.022, 0], [-0.11, 0.22], [-0.088, 0.23]], 0.016), 'cloth_trim', 'waist_trim', 'frost_bodice_trim_R');
  vTrimR.position.set(0.0, 0.04, 0.128);
  addMesh(bSpine1, vTrimR);

  // Sculpted upper bust & fur neckline collar
  const necklineGeo = new THREE.TorusGeometry(0.125, 0.022, 8, 20, Math.PI * 1.15);
  necklineGeo.rotateX(Math.PI * 0.45);
  necklineGeo.rotateZ(-Math.PI * 0.08);
  const neckline = makePartMesh(necklineGeo, 'cloth_trim', 'shoulders', 'frost_fur_collar');
  neckline.position.set(0, -0.01, 0.04);
  addMesh(bChest, neckline);

  // Gold collar chain
  const chainGeo = new THREE.TorusGeometry(0.118, 0.011, 6, 18, Math.PI * 0.9);
  chainGeo.rotateX(Math.PI * 0.56);
  chainGeo.rotateZ(Math.PI * 0.05);
  const chainMesh = makePartMesh(chainGeo, 'gold', 'shoulders', 'frost_gold_chain');
  chainMesh.position.set(0, 0.02, 0.055);
  addMesh(bChest, chainMesh);

  // STERNUM CHEST CRYO CORE (Primary internal energy source!)
  const chestCoreGeo = new THREE.OctahedronGeometry(0.046, 0);
  chestCoreGeo.scale(0.85, 1.35, 0.65);
  const chestCore = makePartMesh(chestCoreGeo, 'energy_source', 'chest_core', 'frost_chest_cryo_core', { emissiveStrength: 0.72 });
  chestCore.position.set(0, -0.055, 0.145);
  addMesh(bChest, chestCore);

  // Gold bezel around chest core
  const bezelGeo = new THREE.TorusGeometry(0.048, 0.010, 6, 12);
  bezelGeo.scale(0.85, 1.30, 0.6);
  const bezelMesh = makePartMesh(bezelGeo, 'gold', 'chest_core', 'frost_chest_core_bezel');
  bezelMesh.position.set(0, -0.055, 0.142);
  addMesh(bChest, bezelMesh);

  // 3. ASYMMETRIC POINTED CRYSTALLINE & FUR PAULDRONS
  const buildPauldron = (sideSign, parentBone, suffix) => {
    const g = new THREE.Group();
    g.name = `pauldron_group_${suffix}`;
    // Swept royal-blue armor wing
    const plateShape = [
      [0, -0.03],
      [sideSign * 0.17, -0.04],
      [sideSign * 0.24, 0.04],
      [sideSign * 0.20, 0.15],
      [sideSign * 0.05, 0.12],
      [0, 0.05]
    ];
    const plate = makePartMesh(createExtrudedFiligreeBlade(plateShape, 0.055), 'armour_primary', 'shoulders', `frost_pauldron_plate_${suffix}`);
    plate.rotation.y = sideSign * -0.22;
    g.add(plate);

    // Snow-white fur edge trim
    const furPts = [
      new THREE.Vector3(0, 0.05, 0.035),
      new THREE.Vector3(sideSign * 0.11, 0.13, 0.025),
      new THREE.Vector3(sideSign * 0.21, 0.15, -0.01),
      new THREE.Vector3(sideSign * 0.23, 0.04, -0.02),
      new THREE.Vector3(sideSign * 0.15, -0.04, 0.035)
    ];
    const furTube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(furPts), 16, 0.021, 8, false);
    g.add(makePartMesh(furTube, 'cloth_trim', 'shoulders', `frost_pauldron_fur_${suffix}`));

    // Sapphire medallion clasp + gold rim
    const clasp = makePartMesh(new THREE.OctahedronGeometry(0.032, 0), 'crystal', 'shoulders', `frost_pauldron_gem_${suffix}`);
    clasp.scale.set(1.0, 1.0, 0.55);
    clasp.position.set(sideSign * 0.08, 0.03, 0.058);
    g.add(clasp);

    const claspRim = makePartMesh(new THREE.TorusGeometry(0.034, 0.008, 6, 12), 'gold', 'shoulders', `frost_pauldron_gold_${suffix}`);
    claspRim.position.set(sideSign * 0.08, 0.03, 0.052);
    g.add(claspRim);

    // Dramatic rear crystalline ice spires rising from pauldron
    const spireMain = makePartMesh(createCrystalSpireGeo(0.038, 0.25, 5, sideSign * 0.35), 'ice', 'shoulders', `frost_pauldron_spire_main_${suffix}`);
    spireMain.position.set(sideSign * 0.14, 0.08, -0.05);
    spireMain.rotation.set(-0.24, 0, sideSign * -0.46);
    g.add(spireMain);

    const spireSub = makePartMesh(createCrystalSpireGeo(0.024, 0.15, 5, sideSign * 0.2), 'crystal', 'shoulders', `frost_pauldron_spire_sub_${suffix}`);
    spireSub.position.set(sideSign * 0.19, 0.04, -0.06);
    spireSub.rotation.set(-0.18, 0, sideSign * -0.82);
    g.add(spireSub);

    g.position.set(sideSign * 0.02, 0.02, 0);
    parentBone.add(g);
    g.traverse(obj => { if (obj.isMesh) meshes.push(obj); });
  };
  buildPauldron(1, bClavL, 'L');
  buildPauldron(-1, bClavR, 'R');

  // 4. NECK, HEAD, SCULPTED FACE & GLOWING CRYO EYES
  const neckGeo = createTaperedLimbGeo(0.055, 0.048, 0.062, 0.13, 12);
  const neckMesh = makePartMesh(neckGeo, 'skin', 'head', 'frost_neck');
  neckMesh.position.set(0, 0.11, 0);
  addMesh(bNeck, neckMesh);

  // Sculpted head silhouette (ovoid jawline + cheekbones)
  const headGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.095),
    new THREE.Vector2(0.048, -0.075),
    new THREE.Vector2(0.084, -0.025),
    new THREE.Vector2(0.098, 0.045),
    new THREE.Vector2(0.094, 0.115),
    new THREE.Vector2(0.062, 0.155),
    new THREE.Vector2(0.002, 0.168)
  ], 18);
  headGeo.scale(0.94, 1.0, 1.06);
  addMesh(bHead, makePartMesh(headGeo, 'skin', 'head', 'frost_head_sculpt'));

  // Face plane highlight (brow, nose bridge, cheekbones)
  const noseGeo = new THREE.ConeGeometry(0.014, 0.042, 4);
  noseGeo.rotateX(Math.PI * 0.42);
  const noseMesh = makePartMesh(noseGeo, 'face', 'face', 'frost_nose_bridge');
  noseMesh.position.set(0, 0.015, 0.105);
  addMesh(bHead, noseMesh);

  // Subtle sculpted lips
  const lipGeo = new THREE.CapsuleGeometry(0.007, 0.022, 4, 6);
  lipGeo.rotateZ(Math.PI / 2);
  const lipMesh = makePartMesh(lipGeo, 'face', 'face', 'frost_lips', { overrideColor: '#b99ec9' });
  lipMesh.position.set(0, -0.032, 0.094);
  addMesh(bHead, lipMesh);

  // Glowing Cryo Eyes (Emissive Channel)
  [-0.034, 0.034].forEach((ex, idx) => {
    const eyeGeo = new THREE.SphereGeometry(0.015, 10, 8);
    eyeGeo.scale(1.35, 0.62, 0.65);
    const eye = makePartMesh(eyeGeo, 'emissive_channel', 'face', `frost_cryo_eye_${idx === 0 ? 'R' : 'L'}`, { emissiveStrength: 1.0 });
    eye.position.set(ex, 0.034, 0.096);
    addMesh(bHead, eye);
  });

  // Forehead Sapphire Jewel
  const gemBrow = makePartMesh(new THREE.OctahedronGeometry(0.016, 0), 'crystal', 'crown', 'frost_forehead_gem', { emissiveStrength: 0.45 });
  gemBrow.scale.set(0.75, 1.35, 0.6);
  gemBrow.position.set(0, 0.092, 0.099);
  addMesh(bHead, gemBrow);

  // 5. 5-POINT SOVEREIGN ICE CROWN
  const circletGeo = new THREE.TorusGeometry(0.102, 0.014, 8, 22);
  circletGeo.rotateX(Math.PI / 2);
  circletGeo.scale(0.96, 1.0, 1.06);
  addMesh(bCrown, makePartMesh(circletGeo, 'gold', 'crown', 'frost_crown_circlet'));

  const crownSpireSpecs = [
    { angle: 0.0,   h: 0.29, r: 0.030, tiltX: -0.08, tiltZ: 0.0,   mat: 'crystal' },
    { angle: 0.48,  h: 0.21, r: 0.024, tiltX: -0.06, tiltZ: -0.24, mat: 'ice' },
    { angle: -0.48, h: 0.21, r: 0.024, tiltX: -0.06, tiltZ: 0.24,  mat: 'ice' },
    { angle: 1.02,  h: 0.16, r: 0.021, tiltX: 0.04,  tiltZ: -0.44, mat: 'crystal' },
    { angle: -1.02, h: 0.16, r: 0.021, tiltX: 0.04,  tiltZ: 0.44,  mat: 'crystal' }
  ];
  crownSpireSpecs.forEach((sp, i) => {
    const spire = makePartMesh(createCrystalSpireGeo(sp.r, sp.h, 5, 0.04), sp.mat, 'crown', `frost_crown_spire_${i}`);
    spire.position.set(Math.sin(sp.angle) * 0.095, 0.0, Math.cos(sp.angle) * 0.102);
    spire.rotation.set(sp.tiltX, sp.angle, sp.tiltZ);
    addMesh(bCrown, spire);
  });

  // 6. SWEPT LONG FROST-BLONDE HAIR CASCADE
  const hairCapGeo = new THREE.SphereGeometry(0.106, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62);
  hairCapGeo.scale(0.98, 1.04, 1.10);
  const hairCap = makePartMesh(hairCapGeo, 'hair', 'hair', 'frost_hair_crown_cap');
  hairCap.position.set(0, 0.048, -0.012);
  addMesh(bHead, hairCap);

  // Side face-framing locks
  [-1, 1].forEach(s => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.082, 0.07, 0.03),
      new THREE.Vector3(s * 0.102, -0.03, 0.045),
      new THREE.Vector3(s * 0.092, -0.14, 0.025)
    ]);
    const lock = makePartMesh(new THREE.TubeGeometry(curve, 12, 0.024, 7, false), 'hair', 'hair', `frost_hair_lock_${s > 0 ? 'L' : 'R'}`);
    addMesh(bHead, lock);
  });

  // Sweeping multi-strand rear hair cascade on 3-bone chain
  const hairStrand1 = makePartMesh(createTaperedLimbGeo(0.095, 0.105, 0.082, 0.25, 10), 'hair', 'hair', 'frost_hair_cascade_01');
  hairStrand1.scale.set(1.25, 1.0, 0.58);
  addMesh(bHair1, hairStrand1);
  const hairStrand2 = makePartMesh(createTaperedLimbGeo(0.084, 0.075, 0.056, 0.24, 10), 'hair', 'hair', 'frost_hair_cascade_02');
  hairStrand2.scale.set(1.22, 1.0, 0.55);
  addMesh(bHair2, hairStrand2);
  const hairStrand3 = makePartMesh(createTaperedLimbGeo(0.056, 0.034, 0.010, 0.22, 8), 'hair', 'hair', 'frost_hair_cascade_03');
  hairStrand3.scale.set(1.15, 1.0, 0.50);
  addMesh(bHair3, hairStrand3);

  // 7. LEFT ARM, GAUNTLET, HAND & SOVEREIGN FROST SCEPTER
  addMesh(bUpperArmL, makePartMesh(createTaperedLimbGeo(0.050, 0.044, 0.038, 0.28, 10), 'skin', 'left_arm', 'frost_upper_arm_L'));
  addMesh(bForearmL, makePartMesh(createTaperedLimbGeo(0.042, 0.036, 0.032, 0.25, 10), 'armour_primary', 'left_arm', 'frost_sleeve_L'));
  // Flared dark-bronze & gold wrist bracer
  const bracerL = makePartMesh(createTaperedLimbGeo(0.052, 0.042, 0.038, 0.13, 8), 'armour_secondary', 'left_arm', 'frost_gauntlet_L');
  bracerL.position.set(0, -0.11, 0);
  addMesh(bForearmL, bracerL);
  const handLGeo = new THREE.SphereGeometry(0.038, 10, 8);
  handLGeo.scale(0.85, 1.25, 0.68);
  const handLMesh = makePartMesh(handLGeo, 'skin', 'left_hand', 'frost_hand_L');
  handLMesh.position.set(0, -0.04, 0.01);
  addMesh(bHandL, handLMesh);

  // SOVEREIGN FROST SCEPTER (Held in Left Hand — Tall Staff with Gold Collars & Blue Crystal Apex)
  const shaftGeo = new THREE.CylinderGeometry(0.018, 0.016, 1.62, 10);
  const shaft = makePartMesh(shaftGeo, 'weapon', 'scepter', 'frost_scepter_shaft');
  shaft.position.set(0, 0.14, 0);
  addMesh(bScepter, shaft);

  // Gold grip rings & lower finial
  [-0.58, -0.44, 0.64].forEach((ry, i) => {
    const ring = makePartMesh(new THREE.CylinderGeometry(0.028, 0.024, 0.065, 10), 'gold', 'scepter', `frost_scepter_gold_${i}`);
    ring.position.set(0, ry, 0);
    addMesh(bScepter, ring);
  });
  const pommelGem = makePartMesh(createCrystalSpireGeo(0.034, 0.11, 5, 0), 'crystal', 'scepter', 'frost_scepter_pommel');
  pommelGem.rotation.x = Math.PI;
  pommelGem.position.set(0, -0.62, 0);
  addMesh(bScepter, pommelGem);

  // Scepter Crowned Gold Cradle & Jagged Blue Crystal Head
  const cradleGeo = createExtrudedFiligreeBlade([
    [-0.085, 0.0], [0.085, 0.0], [0.055, 0.09], [0, 0.04], [-0.055, 0.09]
  ], 0.030);
  const cradle = makePartMesh(cradleGeo, 'gold', 'scepter', 'frost_scepter_cradle');
  cradle.position.set(0, 0.67, 0);
  addMesh(bScepter, cradle);

  const staffCrystalRing = makePartMesh(new THREE.TorusGeometry(0.072, 0.022, 6, 10), 'crystal', 'scepter', 'frost_scepter_ring');
  staffCrystalRing.position.set(0, 0.84, 0);
  addMesh(bScepter, staffCrystalRing);

  const staffApex = makePartMesh(createCrystalSpireGeo(0.052, 0.24, 5, 0), 'crystal', 'scepter', 'frost_scepter_apex_crystal', { emissiveStrength: 0.35 });
  staffApex.position.set(0, 0.90, 0);
  addMesh(bScepter, staffApex);

  const staffCoreOrb = makePartMesh(new THREE.OctahedronGeometry(0.044, 1), 'energy_source', 'scepter', 'frost_scepter_orb', { emissiveStrength: 0.55 });
  staffCoreOrb.position.set(0, 0.84, 0);
  addMesh(bScepter, staffCoreOrb);

  // 8. RIGHT RAISED CASTING ARM, GAUNTLET, OPEN HAND & FLOATING CRYSTAL SHARD
  addMesh(bUpperArmR, makePartMesh(createTaperedLimbGeo(0.050, 0.044, 0.038, 0.28, 10), 'skin', 'right_arm', 'frost_upper_arm_R', { isEnergyConduit: true }));
  addMesh(bForearmR, makePartMesh(createTaperedLimbGeo(0.042, 0.036, 0.032, 0.25, 10), 'armour_primary', 'right_arm', 'frost_sleeve_R', { isEnergyConduit: true }));
  const bracerR = makePartMesh(createTaperedLimbGeo(0.052, 0.042, 0.038, 0.13, 8), 'armour_secondary', 'right_arm', 'frost_gauntlet_R');
  bracerR.position.set(0, -0.11, 0);
  addMesh(bForearmR, bracerR);

  const handRMesh = makePartMesh(handLGeo.clone(), 'skin', 'right_hand', 'frost_palm_R', { isEnergyConduit: true });
  handRMesh.position.set(0, -0.04, 0.01);
  addMesh(bHandR, handRMesh);
  // 4 sculpted casting fingers splayed upward toward shard
  for (let fi = 0; fi < 4; fi++) {
    const fGeo = new THREE.CapsuleGeometry(0.007, 0.042, 3, 5);
    const fMesh = makePartMesh(fGeo, 'skin', 'right_hand', `frost_finger_R_${fi}`);
    const spread = (fi - 1.5) * 0.020;
    fMesh.position.set(spread, -0.082, 0.022 + Math.abs(fi - 1.5) * -0.006);
    fMesh.rotation.set(0.35, 0, spread * 3.0);
    addMesh(bHandR, fMesh);
  }

  // DETACHED FLOATING FACETED CRYSTAL SHARD FOCUS (Release Socket!)
  const shardMainTop = makePartMesh(createCrystalSpireGeo(0.078, 0.22, 6, 0.02), 'floating_focus', 'floating_shard', 'frost_floating_shard_top', { emissiveStrength: 0.65 });
  addMesh(bShard, shardMainTop);
  const shardMainBot = makePartMesh(createCrystalSpireGeo(0.072, 0.14, 6, -0.02), 'crystal', 'floating_shard', 'frost_floating_shard_bot', { emissiveStrength: 0.45 });
  shardMainBot.rotation.x = Math.PI;
  addMesh(bShard, shardMainBot);

  // 3 miniature orbiting crystal splinters
  [
    [0.12, 0.06, 0.03, 0.020, 0.075],
    [-0.11, -0.02, 0.05, 0.018, 0.065],
    [0.04, 0.16, -0.09, 0.016, 0.060]
  ].forEach((sp, i) => {
    const spl = makePartMesh(createCrystalSpireGeo(sp[3], sp[4], 4, 0), 'ice', 'floating_shard', `frost_shard_splinter_${i}`, { emissiveStrength: 0.4 });
    spl.position.set(sp[0], sp[1], sp[2]);
    spl.rotation.set(0.2 * i, 0.6 * i, 0.3);
    addMesh(bShard, spl);
  });

  // 9. COMPLETE LOWER BODY — SCULPTED THIGHS, CALVES, BARE FROST-PALE FEET
  const buildLeg = (thighBone, calfBone, footBone, toeBone, suffix) => {
    addMesh(thighBone, makePartMesh(createTaperedLimbGeo(0.088, 0.074, 0.054, 0.43, 12), 'skin', 'legs', `frost_thigh_${suffix}`));
    addMesh(calfBone, makePartMesh(createTaperedLimbGeo(0.055, 0.056, 0.034, 0.42, 12), 'skin', 'legs', `frost_calf_${suffix}`));

    // Sculpted bare foot (arch + heel + forefoot)
    const footGeo = new THREE.CapsuleGeometry(0.034, 0.115, 5, 10);
    footGeo.rotateX(Math.PI * 0.46);
    footGeo.scale(0.95, 0.68, 1.0);
    const footMesh = makePartMesh(footGeo, 'skin', 'feet', `frost_foot_${suffix}`);
    footMesh.position.set(0, -0.036, 0.052);
    addMesh(footBone, footMesh);

    const toeGeo = new THREE.SphereGeometry(0.030, 8, 6);
    toeGeo.scale(1.05, 0.52, 0.85);
    const toeMesh = makePartMesh(toeGeo, 'skin', 'feet', `frost_toes_${suffix}`);
    toeMesh.position.set(0, 0.012, 0.012);
    addMesh(toeBone, toeMesh);
  };
  buildLeg(bThighL, bCalfL, bFootL, bToeL, 'L');
  buildLeg(bThighR, bCalfR, bFootR, bToeR, 'R');

  // 10. COMPLETE FULL-LENGTH ROYAL-BLUE SPLIT GOWN (5 Animated Skirt Chains — Zero Cutoff!)
  // Front-Left & Front-Right split panels (part cleanly in center to reveal legs & bare feet!)
  const frontLPanel = makePartMesh(createSkirtPanelGeo(0.18, 0.30, 0.88, 0.06, 0.10), 'cloth_primary', 'lower_gown', 'frost_gown_front_L');
  addMesh(bSkirtFL, frontLPanel);
  const frontLTrim = makePartMesh(createSkirtPanelGeo(0.035, 0.048, 0.89, 0.066, 0.106, 8, 2), 'cloth_trim', 'waist_trim', 'frost_gown_trim_FL');
  frontLTrim.position.set(-0.085, 0, 0.012);
  addMesh(bSkirtFL, frontLTrim);

  const frontRPanel = makePartMesh(createSkirtPanelGeo(0.18, 0.30, 0.88, 0.06, 0.10), 'cloth_primary', 'lower_gown', 'frost_gown_front_R');
  addMesh(bSkirtFR, frontRPanel);
  const frontRTrim = makePartMesh(createSkirtPanelGeo(0.035, 0.048, 0.89, 0.066, 0.106, 8, 2), 'cloth_trim', 'waist_trim', 'frost_gown_trim_FR');
  frontRTrim.position.set(0.085, 0, 0.012);
  addMesh(bSkirtFR, frontRTrim);

  // Outer-Side Flared Royal Drapes (sweeping down to ankle/ground level y ≈ 0.06)
  addMesh(bSkirtSL, makePartMesh(createSkirtPanelGeo(0.22, 0.42, 0.90, 0.07, 0.14), 'cloth_primary', 'lower_gown', 'frost_gown_side_L'));
  const sideLTrim = makePartMesh(createSkirtPanelGeo(0.23, 0.43, 0.11, 0.02, 0.02, 3, 6), 'cloth_trim', 'waist_trim', 'frost_gown_hem_SL');
  sideLTrim.position.set(0, -0.79, 0.12);
  addMesh(bSkirtSL, sideLTrim);

  addMesh(bSkirtSR, makePartMesh(createSkirtPanelGeo(0.22, 0.42, 0.90, 0.07, 0.14), 'cloth_primary', 'lower_gown', 'frost_gown_side_R'));
  const sideRTrim = makePartMesh(createSkirtPanelGeo(0.23, 0.43, 0.11, 0.02, 0.02, 3, 6), 'cloth_trim', 'waist_trim', 'frost_gown_hem_SR');
  sideRTrim.position.set(0, -0.79, 0.12);
  addMesh(bSkirtSR, sideRTrim);

  // Rear Royal Gown Train (Full-length grounded hem y ≈ 0.04)
  addMesh(bSkirtBack, makePartMesh(createSkirtPanelGeo(0.32, 0.66, 0.94, 0.08, 0.18), 'cloth_deep', 'lower_gown', 'frost_gown_rear_train'));
  const backHemTrim = makePartMesh(createSkirtPanelGeo(0.60, 0.68, 0.10, 0.02, 0.02, 2, 6), 'cloth_trim', 'waist_trim', 'frost_gown_hem_back');
  backHemTrim.position.set(0, -0.84, 0.17);
  addMesh(bSkirtBack, backHemTrim);

  // 11. SHIMMERING LAYERED ICE-CRYSTAL MANTLE / CAPE (3-Bone Chain)
  const buildCapeWing = (bone, topW, botW, len, suffix) => {
    const capeGeo = createSkirtPanelGeo(topW, botW, len, -0.06, -0.14, 8, 5);
    addMesh(bone, makePartMesh(capeGeo, 'ice', 'ice_cape', `frost_ice_cape_${suffix}`));
    // Faceted icicle tips along cape hem
    for (let k = -1; k <= 1; k++) {
      const tip = makePartMesh(createCrystalSpireGeo(0.028, 0.17, 4, 0), 'crystal', 'ice_cape', `frost_cape_icicle_${suffix}_${k + 1}`);
      tip.rotation.x = Math.PI - 0.18;
      tip.position.set(k * botW * 0.28, -len + 0.02, -0.11);
      addMesh(bone, tip);
    }
  };
  buildCapeWing(bCapeL, 0.18, 0.36, 1.06, 'L');
  buildCapeWing(bCapeC, 0.24, 0.44, 1.14, 'C');
  buildCapeWing(bCapeR, 0.18, 0.36, 1.06, 'R');

  // 12. SCULPTED FROST BOLT PROJECTILE (Hidden until Load Peak / Release!)
  const boltGroup = new THREE.Group();
  boltGroup.name = 'frost_bolt_projectile_mesh';
  const boltHead = makePartMesh(createCrystalSpireGeo(0.065, 0.34, 6, 0), 'emissive_channel', 'projectile', 'frost_bolt_head', { emissiveStrength: 1.0, isProjectile: true });
  boltHead.rotation.x = Math.PI / 2;
  boltGroup.add(boltHead);
  const boltTail = makePartMesh(createCrystalSpireGeo(0.048, 0.22, 5, 0), 'floating_focus', 'projectile', 'frost_bolt_tail', { emissiveStrength: 0.78, isProjectile: true });
  boltTail.rotation.x = -Math.PI / 2;
  boltGroup.add(boltTail);
  bProj.add(boltGroup);
  boltGroup.visible = false;
  boltGroup.traverse(o => { if (o.isMesh) meshes.push(o); });

  // Capture exact neutral rest transforms for all bones so animation poses apply cleanly without drift
  const restPose = {};
  for (const [k, b] of Object.entries(bones)) {
    restPose[k] = {
      pos: b.position.clone(),
      rot: b.rotation.clone(),
      scale: b.scale.clone()
    };
  }

  rootGroup.updateMatrixWorld(true);

  return {
    rootGroup,
    bones,
    sockets,
    meshes,
    restPose,
    boltGroup
  };
}

/* ============================================================================
 * 5. AUTHORED 24FPS -> 60HZ ANIMATION ACTIONS
 *    - neutral_idle (4 sampled frames)
 *    - move_cycle   (6 sampled frames — real leg stride, zero foot slide)
 *    - attack_01_frost_bolt (12 sampled frames F00..F11 — full kinetic & causal energy chain)
 * ============================================================================ */

export const ANIMATION_LIBRARY = {
  neutral_idle: {
    name: 'Neutral Idle',
    fps_source: 24,
    duration_sec: 1.60,
    total_ticks_60hz: 96,
    loop: true,
    frames: [
      { id: 'I00', stage: 'IDLE_BASE',    t: 0.00, tick: 0,  sourceFrame: 0,  energy: { eyes: 0.22, chest: 0.14, conduit: 0.0,  palm: 0.0,  shard: 0.18, scepter: 0.12, reflect: 0.05, releaseFlash: 0.0, residual: 0.0 }, proj: { visible: false, progress: 0 }, pose: { rootY: 0.00, spineX: 0.00, chestY: 0.00, armRZ: 0.00, shardY: 0.00, capeX: 0.00, hairZ: 0.00 } },
      { id: 'I01', stage: 'IDLE_INHALE',  t: 0.40, tick: 24, sourceFrame: 10, energy: { eyes: 0.25, chest: 0.18, conduit: 0.0,  palm: 0.0,  shard: 0.22, scepter: 0.14, reflect: 0.07, releaseFlash: 0.0, residual: 0.0 }, proj: { visible: false, progress: 0 }, pose: { rootY: 0.015, spineX: -0.03, chestY: 0.02, armRZ: -0.04, shardY: 0.04, capeX: 0.04, hairZ: 0.04 } },
      { id: 'I02', stage: 'IDLE_APEX',    t: 0.80, tick: 48, sourceFrame: 19, energy: { eyes: 0.28, chest: 0.20, conduit: 0.0,  palm: 0.0,  shard: 0.25, scepter: 0.16, reflect: 0.08, releaseFlash: 0.0, residual: 0.0 }, proj: { visible: false, progress: 0 }, pose: { rootY: 0.022, spineX: -0.04, chestY: 0.03, armRZ: -0.06, shardY: 0.06, capeX: 0.06, hairZ: 0.06 } },
      { id: 'I03', stage: 'IDLE_EXHALE',  t: 1.20, tick: 72, sourceFrame: 29, energy: { eyes: 0.24, chest: 0.16, conduit: 0.0,  palm: 0.0,  shard: 0.20, scepter: 0.13, reflect: 0.06, releaseFlash: 0.0, residual: 0.0 }, proj: { visible: false, progress: 0 }, pose: { rootY: 0.008, spineX: -0.01, chestY: 0.01, armRZ: -0.02, shardY: 0.02, capeX: 0.02, hairZ: 0.02 } }
    ]
  },

  move_cycle: {
    name: 'Movement Cycle (Glacial Stride)',
    fps_source: 24,
    duration_sec: 1.00,
    total_ticks_60hz: 60,
    loop: true,
    frames: [
      { id: 'M00', stage: 'CONTACT_L',  t: 0.00, tick: 0,  sourceFrame: 0,  energy: { eyes: 0.24, chest: 0.15, conduit: 0.0, palm: 0.0, shard: 0.20, scepter: 0.14, reflect: 0.06, releaseFlash: 0.0, residual: 0.0 }, proj: { visible: false, progress: 0 }, pose: { rootY: 0.00, spineX: 0.10, chestY: -0.10, thighLX: -0.34, calfLX: 0.14, thighRX: 0.28, calfRX: 0.22, armLX: 0.16, armRX: -0.14, skirtBackX: 0.18, capeX: 0.22, hairZ: 0.14, shardY: 0.02 } },
      { id: 'M01', stage: 'DOWN_L',     t: 0.17, tick: 10, sourceFrame: 4,  energy: { eyes: 0.24, chest: 0.16, conduit: 0.0, palm: 0.0, shard: 0.22, scepter: 0.14, reflect: 0.06, releaseFlash: 0.0, residual: 0.0 }, proj: { visible: false, progress: 0 }, pose: { rootY: -0.02, spineX: 0.12, chestY: -0.05, thighLX: -0.16, calfLX: 0.24, thighRX: 0.14, calfRX: 0.36, armLX: 0.08, armRX: -0.06, skirtBackX: 0.22, capeX: 0.26, hairZ: 0.16, shardY: 0.00 } },
      { id: 'M02', stage: 'PASSING_R',  t: 0.33, tick: 20, sourceFrame: 8,  energy: { eyes: 0.26, chest: 0.18, conduit: 0.0, palm: 0.0, shard: 0.24, scepter: 0.16, reflect: 0.07, releaseFlash: 0.0, residual: 0.0 }, proj: { visible: false, progress: 0 }, pose: { rootY: 0.02, spineX: 0.09, chestY: 0.04, thighLX: 0.08, calfLX: 0.12, thighRX: -0.22, calfRX: 0.42, armLX: -0.06, armRX: 0.08, skirtBackX: 0.16, capeX: 0.20, hairZ: 0.12, shardY: 0.04 } },
      { id: 'M03', stage: 'CONTACT_R',  t: 0.50, tick: 30, sourceFrame: 12, energy: { eyes: 0.24, chest: 0.15, conduit: 0.0, palm: 0.0, shard: 0.20, scepter: 0.14, reflect: 0.06, releaseFlash: 0.0, residual: 0.0 }, proj: { visible: false, progress: 0 }, pose: { rootY: 0.00, spineX: 0.10, chestY: 0.10, thighLX: 0.28, calfLX: 0.22, thighRX: -0.34, calfRX: 0.14, armLX: -0.16, armRX: 0.14, skirtBackX: 0.18, capeX: 0.22, hairZ: 0.14, shardY: 0.02 } },
      { id: 'M04', stage: 'DOWN_R',     t: 0.67, tick: 40, sourceFrame: 16, energy: { eyes: 0.24, chest: 0.16, conduit: 0.0, palm: 0.0, shard: 0.22, scepter: 0.14, reflect: 0.06, releaseFlash: 0.0, residual: 0.0 }, proj: { visible: false, progress: 0 }, pose: { rootY: -0.02, spineX: 0.12, chestY: 0.05, thighLX: 0.14, calfLX: 0.36, thighRX: -0.16, calfRX: 0.24, armLX: -0.08, armRX: 0.06, skirtBackX: 0.22, capeX: 0.26, hairZ: 0.16, shardY: 0.00 } },
      { id: 'M05', stage: 'PASSING_L',  t: 0.83, tick: 50, sourceFrame: 20, energy: { eyes: 0.26, chest: 0.18, conduit: 0.0, palm: 0.0, shard: 0.24, scepter: 0.16, reflect: 0.07, releaseFlash: 0.0, residual: 0.0 }, proj: { visible: false, progress: 0 }, pose: { rootY: 0.02, spineX: 0.09, chestY: -0.04, thighLX: -0.22, calfLX: 0.42, thighRX: 0.08, calfRX: 0.12, armLX: 0.06, armRX: -0.08, skirtBackX: 0.16, capeX: 0.20, hairZ: 0.12, shardY: 0.04 } }
    ]
  },

  attack_01_frost_bolt: {
    name: 'Attack 1 — Frost Bolt (Causal 12-Keyframe Chain)',
    fps_source: 24,
    duration_sec: 2.60,
    total_ticks_60hz: 156,
    loop: true,
    frames: [
      {
        id: 'F00', stage: 'NEUTRAL', t: 0.00, tick: 0, sourceFrame: 0, ownership: 'NONE', support: 'DOUBLE_SUPPORT_NEUTRAL',
        energy: { eyes: 0.20, chest: 0.12, conduit: 0.00, palm: 0.00, shard: 0.16, scepter: 0.10, reflect: 0.05, releaseFlash: 0.0, residual: 0.0 },
        proj: { visible: false, state: 'NONE', progress: 0.0 },
        pose: { rootZ: 0.00, rootY: 0.00, spineX: 0.00, chestY: 0.00, headY: 0.00, armRX: 0.00, armRZ: 0.00, forearmRX: 0.00, armLX: 0.00, shardX: 0.00, shardY: 0.00, shardZ: 0.00, thighLX: 0.00, thighRX: 0.00, capeX: 0.00, hairZ: 0.00 }
      },
      {
        id: 'F01', stage: 'INTENT', t: 0.22, tick: 13, sourceFrame: 5, ownership: 'BODY_INIT', support: 'WEIGHT_SHIFT_REAR',
        energy: { eyes: 0.50, chest: 0.36, conduit: 0.08, palm: 0.04, shard: 0.22, scepter: 0.18, reflect: 0.12, releaseFlash: 0.0, residual: 0.0 },
        proj: { visible: false, state: 'NONE', progress: 0.0 },
        pose: { rootZ: -0.04, rootY: -0.015, spineX: -0.08, chestY: -0.22, headY: 0.14, armRX: 0.18, armRZ: 0.14, forearmRX: -0.10, armLX: 0.12, shardX: 0.04, shardY: 0.04, shardZ: -0.06, thighLX: -0.10, thighRX: 0.14, capeX: 0.08, hairZ: 0.08 }
      },
      {
        id: 'F02', stage: 'FORMATION', t: 0.46, tick: 28, sourceFrame: 11, ownership: 'BODY_CORE', support: 'COILED_PLANT_LOW',
        energy: { eyes: 0.68, chest: 0.78, conduit: 0.28, palm: 0.14, shard: 0.34, scepter: 0.28, reflect: 0.26, releaseFlash: 0.0, residual: 0.0 },
        proj: { visible: false, state: 'NONE', progress: 0.0 },
        pose: { rootZ: -0.08, rootY: -0.030, spineX: -0.14, chestY: -0.40, headY: 0.26, armRX: 0.34, armRZ: 0.24, forearmRX: -0.24, armLX: 0.22, shardX: 0.08, shardY: 0.09, shardZ: -0.12, thighLX: -0.16, thighRX: 0.22, capeX: 0.16, hairZ: 0.16 }
      },
      {
        id: 'F03', stage: 'LOAD_EARLY', t: 0.72, tick: 43, sourceFrame: 17, ownership: 'BODY_CONDUIT', support: 'REAR_LOADED',
        energy: { eyes: 0.76, chest: 0.90, conduit: 0.56, palm: 0.38, shard: 0.52, scepter: 0.38, reflect: 0.42, releaseFlash: 0.0, residual: 0.0 },
        proj: { visible: false, state: 'NONE', progress: 0.0 },
        pose: { rootZ: -0.11, rootY: -0.040, spineX: -0.18, chestY: -0.54, headY: 0.36, armRX: 0.46, armRZ: 0.32, forearmRX: -0.34, armLX: 0.28, shardX: 0.10, shardY: 0.14, shardZ: -0.16, thighLX: -0.20, thighRX: 0.28, capeX: 0.22, hairZ: 0.22 }
      },
      {
        id: 'F04', stage: 'LOAD_MID', t: 0.98, tick: 59, sourceFrame: 24, ownership: 'BODY_PALM', support: 'REAR_LOADED_DEEP',
        energy: { eyes: 0.84, chest: 0.96, conduit: 0.82, palm: 0.78, shard: 0.76, scepter: 0.48, reflect: 0.62, releaseFlash: 0.0, residual: 0.0 },
        proj: { visible: false, state: 'FORMING_IN_PALM', progress: 0.0 },
        pose: { rootZ: -0.14, rootY: -0.048, spineX: -0.22, chestY: -0.66, headY: 0.44, armRX: 0.56, armRZ: 0.38, forearmRX: -0.42, armLX: 0.34, shardX: 0.12, shardY: 0.18, shardZ: -0.18, thighLX: -0.24, thighRX: 0.32, capeX: 0.28, hairZ: 0.28 }
      },
      {
        id: 'F05', stage: 'LOAD_PEAK', t: 1.22, tick: 73, sourceFrame: 29, ownership: 'BODY_SHARD_SOCKET', support: 'APEX_COMMITMENT',
        energy: { eyes: 0.96, chest: 1.00, conduit: 0.98, palm: 0.94, shard: 1.00, scepter: 0.62, reflect: 0.84, releaseFlash: 0.18, residual: 0.0 },
        proj: { visible: true, state: 'SOCKET_CHARGED', progress: 0.0 },
        pose: { rootZ: -0.16, rootY: -0.052, spineX: -0.25, chestY: -0.74, headY: 0.50, armRX: 0.64, armRZ: 0.44, forearmRX: -0.48, armLX: 0.38, shardX: 0.14, shardY: 0.21, shardZ: -0.20, thighLX: -0.26, thighRX: 0.35, capeX: 0.32, hairZ: 0.32 }
      },
      {
        id: 'F06', stage: 'RELEASE', t: 1.42, tick: 85, sourceFrame: 34, ownership: 'TRANSFER_TO_PROJECTILE', support: 'FRONT_DRIVE_THRUST',
        energy: { eyes: 0.86, chest: 0.52, conduit: 0.92, palm: 0.78, shard: 1.00, scepter: 0.44, reflect: 0.74, releaseFlash: 1.00, residual: 0.15 },
        proj: { visible: true, state: 'RELEASED', progress: 0.12 },
        pose: { rootZ: 0.14, rootY: 0.025, spineX: 0.24, chestY: 0.48, headY: -0.32, armRX: -0.58, armRZ: -0.14, forearmRX: 0.48, armLX: -0.22, shardX: -0.12, shardY: -0.06, shardZ: 0.28, thighLX: 0.22, thighRX: -0.28, capeX: 0.46, hairZ: -0.22 }
      },
      {
        id: 'F07', stage: 'TRAVEL', t: 1.66, tick: 100, sourceFrame: 40, ownership: 'PROJECTILE', support: 'FRONT_PLANT_FOLLOWTHROUGH',
        energy: { eyes: 0.58, chest: 0.26, conduit: 0.34, palm: 0.38, shard: 0.54, scepter: 0.24, reflect: 0.36, releaseFlash: 0.22, residual: 0.36 },
        proj: { visible: true, state: 'TRAVEL', progress: 0.48 },
        pose: { rootZ: 0.18, rootY: 0.00, spineX: 0.28, chestY: 0.56, headY: -0.36, armRX: -0.68, armRZ: -0.18, forearmRX: 0.56, armLX: -0.28, shardX: -0.16, shardY: -0.10, shardZ: 0.34, thighLX: 0.26, thighRX: -0.32, capeX: 0.54, hairZ: -0.30 }
      },
      {
        id: 'F08', stage: 'CONTACT', t: 1.88, tick: 113, sourceFrame: 45, ownership: 'PROJECTILE_CONTACT', support: 'STABILIZE_FRONT',
        energy: { eyes: 0.44, chest: 0.18, conduit: 0.16, palm: 0.22, shard: 0.36, scepter: 0.16, reflect: 0.22, releaseFlash: 0.0, residual: 0.44 },
        proj: { visible: true, state: 'CONTACT', progress: 0.88 },
        pose: { rootZ: 0.12, rootY: -0.01, spineX: 0.18, chestY: 0.36, headY: -0.22, armRX: -0.44, armRZ: -0.10, forearmRX: 0.34, armLX: -0.16, shardX: -0.08, shardY: -0.06, shardZ: 0.20, thighLX: 0.18, thighRX: -0.20, capeX: 0.36, hairZ: -0.18 }
      },
      {
        id: 'F09', stage: 'IMPACT_RECOIL', t: 2.10, tick: 126, sourceFrame: 50, ownership: 'WORLD_IMPACT', support: 'RECOIL_ABSORB',
        energy: { eyes: 0.38, chest: 0.16, conduit: 0.06, palm: 0.14, shard: 0.26, scepter: 0.14, reflect: 0.16, releaseFlash: 0.0, residual: 0.78 },
        proj: { visible: true, state: 'IMPACT', progress: 1.00 },
        pose: { rootZ: -0.06, rootY: -0.022, spineX: -0.10, chestY: -0.16, headY: 0.10, armRX: 0.14, armRZ: 0.12, forearmRX: -0.12, armLX: 0.10, shardX: 0.04, shardY: 0.04, shardZ: -0.06, thighLX: -0.08, thighRX: 0.12, capeX: -0.08, hairZ: 0.14 }
      },
      {
        id: 'F10', stage: 'RECOVERY', t: 2.36, tick: 142, sourceFrame: 57, ownership: 'RESIDUAL', support: 'RECOVER_CENTER',
        energy: { eyes: 0.26, chest: 0.14, conduit: 0.00, palm: 0.06, shard: 0.20, scepter: 0.12, reflect: 0.10, releaseFlash: 0.0, residual: 0.42 },
        proj: { visible: false, state: 'DISSIPATING', progress: 1.00 },
        pose: { rootZ: -0.02, rootY: -0.006, spineX: -0.03, chestY: -0.05, headY: 0.03, armRX: 0.04, armRZ: 0.04, forearmRX: -0.04, armLX: 0.03, shardX: 0.01, shardY: 0.01, shardZ: -0.02, thighLX: -0.03, thighRX: 0.04, capeX: 0.02, hairZ: 0.04 }
      },
      {
        id: 'F11', stage: 'DISSIPATION', t: 2.60, tick: 156, sourceFrame: 62, ownership: 'NONE', support: 'DOUBLE_SUPPORT_NEUTRAL',
        energy: { eyes: 0.20, chest: 0.12, conduit: 0.00, palm: 0.00, shard: 0.16, scepter: 0.10, reflect: 0.05, releaseFlash: 0.0, residual: 0.12 },
        proj: { visible: false, state: 'FADING', progress: 1.00 },
        pose: { rootZ: 0.00, rootY: 0.00, spineX: 0.00, chestY: 0.00, headY: 0.00, armRX: 0.00, armRZ: 0.00, forearmRX: 0.00, armLX: 0.00, shardX: 0.00, shardY: 0.00, shardZ: 0.00, thighLX: 0.00, thighRX: 0.00, capeX: 0.00, hairZ: 0.00 }
      }
    ]
  }
};

/**
 * Apply any frame pose (plus optional interactive joint overrides from sandbox sliders)
 * cleanly to Frost's 3D rig without ever accumulating drift.
 */
export function applyFrostPose(rig, frameSpec, jointOverrides = null) {
  const { bones, restPose, boltGroup, sockets } = rig;
  for (const [k, b] of Object.entries(bones)) {
    b.position.copy(restPose[k].pos);
    b.rotation.copy(restPose[k].rot);
    b.scale.copy(restPose[k].scale);
  }

  const p = frameSpec?.pose || {};
  const ov = jointOverrides || {};

  // Root displacement (ground anchor stays locked on Y=0, pelvis absorbs bob/shift)
  bones.pelvis.position.y += (p.rootY || 0);
  bones.pelvis.position.z += (p.rootZ || 0);

  // Spine & Chest kinetic twist
  const spineX = (p.spineX || 0) + (ov.spineX || 0);
  const chestY = (p.chestY || 0) + (ov.chestY || 0);
  bones.spine_01.rotation.x += spineX * 0.45;
  bones.spine_02.rotation.x += spineX * 0.55;
  bones.chest.rotation.y += chestY;
  bones.head.rotation.y += (p.headY || 0) + (ov.headY || 0);

  // Casting Right Arm (Primary causal attack chain)
  bones.upper_arm_R.rotation.x += (p.armRX || 0) + (ov.armRX || 0);
  bones.upper_arm_R.rotation.z += (p.armRZ || 0) + (ov.armRZ || 0);
  bones.forearm_R.rotation.x += (p.forearmRX || 0) + (ov.forearmRX || 0);

  // Left Scepter Arm (Counterbalance)
  bones.upper_arm_L.rotation.x += (p.armLX || 0) + (ov.armLX || 0);
  bones.forearm_L.rotation.x += (p.armLX || 0) * -0.45;
  bones.scepter_ctrl.rotation.x += (p.armLX || 0) * 0.35;

  // Floating Shard Focus
  bones.floating_focus_ctrl.position.x += (p.shardX || 0);
  bones.floating_focus_ctrl.position.y += (p.shardY || 0) + (ov.shardY || 0);
  bones.floating_focus_ctrl.position.z += (p.shardZ || 0);
  bones.floating_focus_ctrl.rotation.y += (frameSpec?.t || 0) * 1.4;

  // Legs & Grounded Feet compensation
  const tLX = (p.thighLX || 0) + (ov.thighLX || 0);
  const tRX = (p.thighRX || 0) + (ov.thighRX || 0);
  bones.thigh_L.rotation.x += tLX;
  bones.calf_L.rotation.x += (p.calfLX || Math.max(0, -tLX * 0.65));
  bones.foot_L.rotation.x -= (tLX + (p.calfLX || Math.max(0, -tLX * 0.65))) * 0.7;

  bones.thigh_R.rotation.x += tRX;
  bones.calf_R.rotation.x += (p.calfRX || Math.max(0, -tRX * 0.65));
  bones.foot_R.rotation.x -= (tRX + (p.calfRX || Math.max(0, -tRX * 0.65))) * 0.7;

  // Split Gown secondary drag (follows legs cleanly so thighs never clip harshly)
  bones.skirt_front_L.rotation.x += tLX * 0.55;
  bones.skirt_front_R.rotation.x += tRX * 0.55;
  bones.skirt_side_L.rotation.z += (p.capeX || 0) * 0.16;
  bones.skirt_side_R.rotation.z -= (p.capeX || 0) * 0.16;
  bones.skirt_back.rotation.x += (p.skirtBackX || (p.capeX || 0) * 0.35);

  // Ice Cape & Hair Cascade secondary motion
  const capeDrag = (p.capeX || 0) + (ov.capeX || 0);
  bones.cape_L.rotation.x += capeDrag * 0.65;
  bones.cape_C.rotation.x += capeDrag * 0.85;
  bones.cape_R.rotation.x += capeDrag * 0.65;

  const hairSwing = (p.hairZ || 0);
  bones.hair_01.rotation.z += hairSwing * 0.5;
  bones.hair_02.rotation.z += hairSwing * 0.8;
  bones.hair_03.rotation.z += hairSwing * 1.1;

  // Update world matrices before reading release socket for projectile placement!
  rig.rootGroup.updateMatrixWorld(true);

  const projSpec = frameSpec?.proj || { visible: false, progress: 0 };
  boltGroup.visible = !!projSpec.visible;
  if (projSpec.visible) {
    const relPos = new THREE.Vector3();
    sockets.projectile_release.getWorldPosition(relPos);
    const travelDist = (projSpec.progress || 0) * 1.45;
    // Projectile launches forward (+Z) and slightly outward along Frost's aiming line
    bones.projectile_ctrl.position.set(
      relPos.x - travelDist * 0.12,
      relPos.y - travelDist * 0.04,
      relPos.z + travelDist
    );
    const s = projSpec.state === 'SOCKET_CHARGED' ? 0.58 : (projSpec.state === 'IMPACT' ? 1.25 : 1.0);
    bones.projectile_ctrl.scale.setScalar(s);
    rig.rootGroup.updateMatrixWorld(true);
  }
}

/**
 * Extract exact world-space & orthographic NDC/grid coordinates of all 18 dynamic sockets.
 */
export function sampleDynamicSockets(rig, camera) {
  rig.rootGroup.updateMatrixWorld(true);
  const out = {};
  const v = new THREE.Vector3();
  for (const [name, obj] of Object.entries(rig.sockets)) {
    obj.getWorldPosition(v);
    const world = [Number(v.x.toFixed(4)), Number(v.y.toFixed(4)), Number(v.z.toFixed(4))];
    v.project(camera);
    const col = Number((((v.x + 1) * 0.5) * (CAMERA_CONTRACT.ascii_grid.cols - 1)).toFixed(2));
    const row = Number((((1 - v.y) * 0.5) * (CAMERA_CONTRACT.ascii_grid.rows - 1)).toFixed(2));
    out[name] = { world, grid: [col, row], ndc: [Number(v.x.toFixed(4)), Number(v.y.toFixed(4)), Number(v.z.toFixed(4))] };
  }
  return out;
}

/**
 * Build real Three.js AnimationClips (24fps authored actions) for GLB/GLTF interchange export.
 */
export function buildFrostAnimationClips(rig) {
  const clips = [];
  const boneNames = Object.keys(rig.bones);

  for (const [actionKey, action] of Object.entries(ANIMATION_LIBRARY)) {
    const times = action.frames.map(f => f.t);
    const posSamples = {};
    const quatSamples = {};
    for (const bn of boneNames) {
      posSamples[bn] = [];
      quatSamples[bn] = [];
    }

    for (const frame of action.frames) {
      applyFrostPose(rig, frame);
      for (const bn of boneNames) {
        const b = rig.bones[bn];
        posSamples[bn].push(b.position.x, b.position.y, b.position.z);
        const q = b.quaternion;
        quatSamples[bn].push(q.x, q.y, q.z, q.w);
      }
    }

    const tracks = [];
    for (const bn of boneNames) {
      tracks.push(new THREE.VectorKeyframeTrack(`${bn}.position`, times, posSamples[bn]));
      tracks.push(new THREE.QuaternionKeyframeTrack(`${bn}.quaternion`, times, quatSamples[bn]));
    }
    const clip = new THREE.AnimationClip(actionKey, action.duration_sec, tracks);
    clip.optimize();
    clips.push(clip);
  }

  // Restore clean neutral pose after sampling
  applyFrostPose(rig, ANIMATION_LIBRARY.attack_01_frost_bolt.frames[0]);
  return clips;
}
