/**
 * KIZUNA Authoritative Neutral 3D Model — Frost (Full-Color Floating Ice Maiden)
 *
 * Primary Visual Authority: public/assets/aistudio/image_b470d595.png
 * Secondary Support Ref:    public/assets/aistudio/image_6b05e968.png
 * Husky Companion:          DEFERRED_CREATOR_DECISION (explicitly omitted)
 * Primary Instrument:       Tall Ornate Blue/Gold Crystal Staff (release socket: STAFF_TIP)
 *
 * Coordinate convention:
 *   - Right-handed Y-up, meters:
 *       y = 0.000  -> Ground plane (ground_anchor & shadow_anchor)
 *       y = 0.00..0.44 -> Ice pedestal & central frost projection
 *       y = 0.30..0.44 -> Exposed floating bare feet with sculpted ankles & 5 toes each
 *       y = 0.42..1.16 -> Visible sculpted thighs, knees & calves through high-slit dress
 *       y = 1.14..1.50 -> Lowered royal-navy corset bodice, open neckline, crimson bow & sapphire orb
 *       y = 1.48..1.74 -> Exposed upper chest, visible collarbones, bare shoulder caps & uncovered neck
 *       y = 1.66..2.14 -> Sculpted face, wavy pale-blonde hair & 7-spire crystalline crown
 *       y = 0.54..2.34 -> Tall ornate blue/gold crystal staff held in left hand (+X)
 *   - +Z = character front (facing camera in FRONT/SOUTH view)
 *   - +X = character left (viewer right in FRONT view — holds tall crystal staff)
 *   - -X = character right (viewer left in FRONT view — extended channeling arm + shimmering cape sweep)
 *
 * Strictly NEUTRAL MODEL CHECKPOINT: BARE SHOULDERS & OPEN NECKLINE (FROST_BARE_SHOULDERS_OPEN_NECKLINE).
 */

import * as THREE from 'three';

/* ============================================================================
 * 1. AUTHORITATIVE MATERIAL & SEMANTIC REGISTRIES (Zero Black-Interior Darks)
 * ============================================================================ */

export const MATERIAL_REGISTRY = {
  skin:            { id: 1,  baseHex: '#dcdaf3', shadowHex: '#9294bd', hiHex: '#f5f4ff', idColor: '#f5b8a8', roughness: 0.52, metalness: 0.03 },
  face:            { id: 2,  baseHex: '#e3dff7', shadowHex: '#9a96c2', hiHex: '#faf8ff', idColor: '#ff7aa2', roughness: 0.48, metalness: 0.04 },
  eye_iris:        { id: 3,  baseHex: '#59c9ff', shadowHex: '#256099', hiHex: '#e8fbff', idColor: '#00f5d4', roughness: 0.15, metalness: 0.10 },
  hair:            { id: 4,  baseHex: '#e2d7bc', shadowHex: '#9e9278', hiHex: '#f7f3e4', idColor: '#fde047', roughness: 0.46, metalness: 0.06 },
  cloth_primary:   { id: 5,  baseHex: '#1f64d8', shadowHex: '#15398c', hiHex: '#60b0ff', idColor: '#2563eb', roughness: 0.68, metalness: 0.06 },
  cloth_deep:      { id: 6,  baseHex: '#17337d', shadowHex: '#102257', hiHex: '#3560b8', idColor: '#1e3a8a', roughness: 0.74, metalness: 0.05 },
  cloth_trim:      { id: 7,  baseHex: '#dceeff', shadowHex: '#84a9cc', hiHex: '#ffffff', idColor: '#e2e8f0', roughness: 0.40, metalness: 0.16 },
  fur_trim:        { id: 8,  baseHex: '#eaf4ff', shadowHex: '#9eb6d4', hiHex: '#ffffff', idColor: '#cbd5e1', roughness: 0.85, metalness: 0.02 },
  ribbon_crimson:  { id: 9,  baseHex: '#c92e4e', shadowHex: '#7d1b32', hiHex: '#f26d88', idColor: '#ef4444', roughness: 0.56, metalness: 0.08 },
  armour_primary:  { id: 10, baseHex: '#248ae6', shadowHex: '#164d94', hiHex: '#8cd4ff', idColor: '#0284c7', roughness: 0.28, metalness: 0.60 },
  gold:            { id: 11, baseHex: '#e6ae35', shadowHex: '#946218', hiHex: '#ffe38c', idColor: '#f59e0b', roughness: 0.22, metalness: 0.88 },
  staff_grip:      { id: 12, baseHex: '#636c7e', shadowHex: '#373e4d', hiHex: '#9aa6bd', idColor: '#64748b', roughness: 0.42, metalness: 0.65 },
  crystal:         { id: 13, baseHex: '#5ac4ff', shadowHex: '#2565a8', hiHex: '#e4f8ff', idColor: '#38bdf8', roughness: 0.14, metalness: 0.22 },
  staff_orb_core:  { id: 14, baseHex: '#f7df79', shadowHex: '#b59233', hiHex: '#fff9d6', idColor: '#facc15', roughness: 0.10, metalness: 0.18 },
  ice_cape:        { id: 15, baseHex: '#63c2ff', shadowHex: '#296ec2', hiHex: '#e8f9ff', idColor: '#22d3ee', roughness: 0.18, metalness: 0.12 },
  ice_pedestal:    { id: 16, baseHex: '#a8dfff', shadowHex: '#4f86c6', hiHex: '#f2fbff', idColor: '#93c5fd', roughness: 0.20, metalness: 0.10 }
};

export const SEMANTIC_REGISTRY = {
  crown:                    { id: 1,  color: '#fbbf24', label: 'Crystalline Crown' },
  head_face:                { id: 2,  color: '#f472b6', label: 'Head, Face & Eyes' },
  hair:                     { id: 3,  color: '#fde047', label: 'Blonde Hair' },
  pauldrons:                { id: 4,  color: '#334155', label: 'SUPERSEDED_PAULDRONS (INACTIVE IN NORMAL FROST)', deprecated: true },
  bodice:                   { id: 5,  color: '#34d399', label: 'Lowered Open-Neckline Corset Bodice' },
  ribbon_brooch:            { id: 6,  color: '#f87171', label: 'Crimson Bow & Chest Orb (On Lowered Bodice)' },
  right_arm:                { id: 7,  color: '#fb923c', label: 'Right Arm & Gold Bracer' },
  right_hand:               { id: 8,  color: '#fdba74', label: 'Right Open Hand' },
  left_arm:                 { id: 9,  color: '#60a5fa', label: 'Left Arm & Gauntlet' },
  left_hand:                { id: 10, color: '#93c5fd', label: 'Left Staff-Grip Hand' },
  staff_shaft_gold:         { id: 11, color: '#f59e0b', label: 'Staff Shaft & Gold Pommel' },
  staff_crystal:            { id: 12, color: '#06b6d4', label: 'Staff Crystal Head & Orb' },
  high_slit_dress:          { id: 13, color: '#818cf8', label: 'High-Slit Royal Dress' },
  dress_trim:               { id: 14, color: '#e2e8f0', label: 'Silver Dress Embroidery' },
  visible_legs:             { id: 15, color: '#fda4af', label: 'Visible Thighs & Calves' },
  floating_feet:            { id: 16, color: '#4ade80', label: 'Exposed Floating Feet & Toes' },
  ice_cape:                 { id: 17, color: '#67e8f9', label: 'Ice Angel Wings (Mid-Back Mount)' },
  ice_pedestal:             { id: 18, color: '#a5b4fc', label: 'Compact 25% White Ice Base & Blue Icicles' },
  FROST_NECK:               { id: 19, color: '#fca5a5', label: 'Exposed Neck Column' },
  FROST_COLLARBONE_LEFT:    { id: 20, color: '#fdba74', label: 'Left Collarbone Region' },
  FROST_COLLARBONE_RIGHT:   { id: 21, color: '#fed7aa', label: 'Right Collarbone Region' },
  FROST_SHOULDER_CAP_LEFT:  { id: 22, color: '#f9a8d4', label: 'Bare Left Shoulder Cap' },
  FROST_SHOULDER_CAP_RIGHT: { id: 23, color: '#ec4899', label: 'Bare Right Shoulder Cap' },
  FROST_UPPER_CHEST:        { id: 24, color: '#fecdd3', label: 'Exposed Upper Chest Below Collarbones' },
  FROST_OPEN_NECKLINE:      { id: 25, color: '#fef08a', label: 'Open Low-Structured Dress Neckline' },
  FROST_BODICE_TOP_EDGE:    { id: 26, color: '#ffffff', label: 'Lowered Silver Dress Bodice Top Rim' }
};

/* ============================================================================
 * 2. LOCKED 8-DIRECTION ORTHOGRAPHIC CAMERAS + 8 CLOSE-UP PRESETS
 * ============================================================================ */

export const CAMERA_CONTRACT = {
  projection: 'ORTHOGRAPHIC',
  elevation_deg: 6, // Clean studio orthographic elevation matching reference eye-level
  ortho_half_height: 1.44,
  target: [0.0, 1.18, 0.0],
  distance: 7.5,
  floor_plane_y: 0.0,
  render_resolution: { width: 384, height: 420 },
  safety_margin_min_px: 14,
  directions_8: {
    FRONT:      { azimuth_deg: 0,    compass: 'SOUTH',     label: 'Front (South 0°)' },
    SOUTHEAST:  { azimuth_deg: 36,   compass: 'SOUTHEAST', label: 'Front-Right 3/4 (SE +36°)' },
    LEFT_SIDE:  { azimuth_deg: 90,   compass: 'EAST',      label: 'Left Side (East +90°)' },
    NORTHEAST:  { azimuth_deg: 138,  compass: 'NORTHEAST', label: 'Rear-Right 3/4 (NE +138°)' },
    REAR:       { azimuth_deg: 180,  compass: 'NORTH',     label: 'Rear (North 180°)' },
    NORTHWEST:  { azimuth_deg: -138, compass: 'NORTHWEST', label: 'Rear-Left 3/4 (NW -138°)' },
    RIGHT_SIDE: { azimuth_deg: -90,  compass: 'WEST',      label: 'Right Side (West -90°)' },
    SOUTHWEST:  { azimuth_deg: -36,  compass: 'SOUTHWEST', label: 'Front-Left 3/4 (SW -36°)' }
  },
  closeups: {
    face_crown:     { target: [0.0,  1.90, 0.04], halfHeight: 0.34, azimuth_deg: -10, elevation_deg: 4,  label: '10. Face & Crown Close-Up' },
    shoulder_cape:  { target: [-0.14, 1.48, -0.02], halfHeight: 0.50, azimuth_deg: -24, elevation_deg: 8,  label: '11. Shoulder & Cape Close-Up' },
    hands_grip:     { target: [0.16, 1.32, 0.08], halfHeight: 0.64, azimuth_deg: 6,   elevation_deg: 4,  label: '12. Both Hands & Staff Grip' },
    full_staff:     { target: [0.56, 1.44, 0.06], halfHeight: 1.00, azimuth_deg: 12,  elevation_deg: 3,  label: '13. Full Crystal Staff Close-Up' },
    high_slit_dress:{ target: [0.0,  0.90, 0.08], halfHeight: 0.54, azimuth_deg: 6,   elevation_deg: 5,  label: '14. High-Slit Dress Close-Up' },
    visible_legs:   { target: [0.0,  0.76, 0.06], halfHeight: 0.44, azimuth_deg: -8,  elevation_deg: 5,  label: '15. Visible Legs Close-Up' },
    floating_feet:  { target: [0.0,  0.40, 0.08], halfHeight: 0.25, azimuth_deg: -12, elevation_deg: 10, label: '16. Floating Feet & Toes Close-Up' },
    ice_pedestal:   { target: [0.0,  0.24, 0.0],  halfHeight: 0.42, azimuth_deg: 8,   elevation_deg: 14, label: '17. Ice Pedestal & Projection' }
  }
};

export function createOrthographicCameraFromSpec(spec, aspect = 384 / 420) {
  const hh = spec.halfHeight || CAMERA_CONTRACT.ortho_half_height;
  const hw = hh * aspect;
  const cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, 0.1, 30);
  const az = THREE.MathUtils.degToRad(spec.azimuth_deg ?? 0);
  const el = THREE.MathUtils.degToRad(spec.elevation_deg ?? CAMERA_CONTRACT.elevation_deg);
  const d = CAMERA_CONTRACT.distance;
  const [tx, ty, tz] = spec.target || CAMERA_CONTRACT.target;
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
 * 3. SCULPTED GEOMETRY BUILDERS (Non-Primitive Stylized Anatomy & Costuming)
 * ============================================================================ */

function inferPartLayer(materialId, semanticId, name) {
  if (semanticId === 'ice_pedestal') return 'PEDESTAL';
  if (semanticId === 'ice_cape') return 'CAPE_BACK';
  if (semanticId === 'staff_shaft_gold' || semanticId === 'staff_crystal') return 'STAFF_PROP';
  if (semanticId === 'hair' || semanticId === 'crown') return 'HAIR_CROWN';
  if (['bodice', 'ribbon_brooch', 'high_slit_dress', 'dress_trim', 'FROST_OPEN_NECKLINE', 'FROST_BODICE_TOP_EDGE'].includes(semanticId)) {
    return 'BODICE_DRESS';
  }
  if (['right_arm', 'left_arm'].includes(semanticId) && (materialId === 'armour_primary' || materialId === 'fur_trim' || materialId === 'gold')) {
    return 'BODICE_DRESS';
  }
  return 'BODY_ANATOMY';
}

function makePart(geometry, materialId, semanticId, name, opts = {}) {
  const mSpec = MATERIAL_REGISTRY[materialId] || MATERIAL_REGISTRY.cloth_primary;
  const sSpec = SEMANTIC_REGISTRY[semanticId] || SEMANTIC_REGISTRY.bodice;
  const mat = new THREE.MeshStandardMaterial({
    name: `mat_${materialId}`,
    color: new THREE.Color(opts.overrideColor || mSpec.baseHex),
    roughness: mSpec.roughness,
    metalness: mSpec.metalness,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = name;
  mesh.userData = {
    materialId,
    materialNumericId: mSpec.id,
    semanticId,
    semanticNumericId: sSpec.id,
    baseColorHex: opts.overrideColor || mSpec.baseHex,
    shadowColorHex: opts.shadowColorHex || mSpec.shadowHex,
    hiColorHex: opts.hiColorHex || mSpec.hiHex,
    partLayer: opts.partLayer || inferPartLayer(materialId, semanticId, name)
  };
  return mesh;
}

function createAnatomicalLimb(profileRadii, length, radialSegs = 18, scaleX = 1.0, scaleZ = 1.0) {
  // t = 0 is proximal top (y = 0); t = 1 is distal bottom (y = -length)
  const pts = [new THREE.Vector2(0.002, -length)];
  for (let i = profileRadii.length - 1; i >= 0; i--) {
    const [t, r] = profileRadii[i];
    pts.push(new THREE.Vector2(r, -t * length));
  }
  pts.push(new THREE.Vector2(0.002, 0));
  const g = new THREE.LatheGeometry(pts, radialSegs);
  g.scale(scaleX, 1.0, scaleZ);
  g.computeVertexNormals();
  return g;
}

function createCrystalSpire(rBase, rMid, height, sides = 5, leanX = 0, leanZ = 0) {
  const geo = new THREE.BufferGeometry();
  const verts = [];
  const ring0 = [];
  const ring1 = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const mod = 0.86 + 0.24 * Math.cos(i * 2.3);
    ring0.push([Math.cos(a) * rBase * mod, 0, Math.sin(a) * rBase * mod]);
    ring1.push([Math.cos(a + 0.16) * rMid * mod + leanX * 0.35, height * 0.36, Math.sin(a + 0.16) * rMid * mod + leanZ * 0.35]);
  }
  const bot = [0, -height * 0.12, 0];
  const tip = [leanX, height, leanZ];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    verts.push(...bot, ...ring0[j], ...ring0[i]);
    verts.push(...ring0[i], ...ring0[j], ...ring1[j]);
    verts.push(...ring0[i], ...ring1[j], ...ring1[i]);
    verts.push(...ring1[i], ...ring1[j], ...tip);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

function createExtrudedPlate(points2D, depth = 0.02, bevel = 0.006) {
  const shape = new THREE.Shape();
  shape.moveTo(points2D[0][0], points2D[0][1]);
  for (let i = 1; i < points2D.length; i++) shape.lineTo(points2D[i][0], points2D[i][1]);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2
  });
  g.translate(0, 0, -depth * 0.5);
  g.computeVertexNormals();
  return g;
}

function createCurvedClothStrip(widthFn, curveZFn, curveXFn, height, segsY = 14, segsX = 6, pleatAmp = 0.012) {
  const geo = new THREE.BufferGeometry();
  const pos = [];
  const uvs = [];
  const idx = [];
  for (let iy = 0; iy <= segsY; iy++) {
    const v = iy / segsY;
    const y = -v * height;
    const w = widthFn(v);
    const cz = curveZFn(v);
    const cx = curveXFn(v);
    for (let ix = 0; ix <= segsX; ix++) {
      const u = ix / segsX;
      const lx = (u - 0.5) * w;
      const arch = Math.cos((u - 0.5) * Math.PI) * 0.036;
      const pleat = Math.sin(u * Math.PI * 3) * pleatAmp * v;
      pos.push(cx + lx, y, cz + arch + pleat);
      uvs.push(u, 1 - v);
    }
  }
  for (let iy = 0; iy < segsY; iy++) {
    for (let ix = 0; ix < segsX; ix++) {
      const a = iy * (segsX + 1) + ix;
      const b = a + 1;
      const c = a + (segsX + 1);
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function createSnowflakeMesh(radius, materialId, semanticId, name) {
  const g = new THREE.Group();
  g.name = name;
  const meshes = [];
  for (let i = 0; i < 3; i++) {
    const arm = makePart(
      createExtrudedPlate([[-radius, -radius * 0.11], [radius, -radius * 0.11], [radius, radius * 0.11], [-radius, radius * 0.11]], 0.008, 0.002),
      materialId, semanticId, `${name}_arm_${i}`
    );
    arm.rotation.z = (i * Math.PI) / 3;
    g.add(arm);
    meshes.push(arm);
  }
  return { group: g, meshes };
}

/* ============================================================================
 * 4. BUILD COMPLETE AUTHORITATIVE NEUTRAL 3D FROST (Floating Ice Maiden)
 * ============================================================================ */

export function buildFrostIceMaidenNeutral() {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'Frost_IceMaiden_Authoritative_Neutral';

  const bones = {};
  const sockets = {};
  const meshes = [];

  const regBone = (name, parent, pos = [0, 0, 0], rot = [0, 0, 0]) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(pos[0], pos[1], pos[2]);
    b.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(b);
    bones[name] = b;
    return b;
  };
  const regSocket = (name, parent, pos = [0, 0, 0]) => {
    const s = new THREE.Object3D();
    s.name = `socket_${name}`;
    s.position.set(pos[0], pos[1], pos[2]);
    s.userData = { isSocket: true, socketName: name };
    parent.add(s);
    sockets[name] = s;
    return s;
  };
  const addMesh = (parent, m) => {
    parent.add(m);
    meshes.push(m);
    return m;
  };

  /* --- 42-BONE FULL FLOATING ICE MAIDEN SKELETON HIERARCHY --- */
  const bRoot      = regBone('root', rootGroup, [0, 0, 0]);
  const bPedestal  = regBone('pedestal_ctrl', bRoot, [0, 0, 0]);

  // Body altitude root (tracks floating elevation independently from floor ground_anchor y=0)
  const bFloatCtrl = regBone('float_altitude_ctrl', bRoot, [0, 0.30, 0.04]);
  const bPelvis    = regBone('pelvis', bFloatCtrl, [0, 0.90, 0], [0.02, -0.05, 0.015]);
  const bSpine1    = regBone('spine_01', bPelvis, [0, 0.12, 0], [-0.02, 0.02, -0.015]);
  const bSpine2    = regBone('spine_02', bSpine1, [0, 0.14, 0], [-0.02, 0.02, 0]);
  const bChest     = regBone('chest', bSpine2, [0, 0.14, 0], [0, 0.02, 0]);
  const bNeck      = regBone('neck', bChest, [0, 0.09, 0.008]);
  const bHead      = regBone('head', bNeck, [0, 0.13, 0.012], [-0.04, 0.06, 0.015]);
  const bCrown     = regBone('crown_ctrl', bHead, [0, 0.105, -0.006]);

  // Hair chains (framed face + tucked cleanly behind bare shoulder caps & exposed neck)
  const bHairL     = regBone('hair_L', bHead, [0.088, 0.032, -0.014], [0.06, 0.08, 0.08]);
  const bHairR     = regBone('hair_R', bHead, [-0.088, 0.032, -0.014], [0.06, -0.08, -0.08]);
  const bHairBack1 = regBone('hair_01', bHead, [0, 0.03, -0.084], [0.18, 0, 0]);
  const bHairBack2 = regBone('hair_02', bHairBack1, [0, -0.16, -0.04], [0.10, 0, 0]);

  // Bare Shoulders & Arms (natural downward feminine shoulder slope — zero pauldron boxes!)
  // Character Right (-X, viewer-left): graceful slightly-outward channeling arm
  const bClavR     = regBone('clavicle_R', bChest, [-0.090, 0.016, -0.004]);
  const bUpperArmR = regBone('upper_arm_R', bClavR, [-0.092, -0.030, 0], [0.08, -0.06, -0.24]);
  const bForearmR  = regBone('forearm_R', bUpperArmR, [0, -0.27, 0], [-0.24, 0.08, -0.10]);
  const bHandR     = regBone('hand_R', bForearmR, [0, -0.24, 0], [0.14, 0.12, -0.08]);

  // Character Left (+X, viewer-right): extended arm holding the Tall Blue/Gold Crystal Staff!
  const bClavL     = regBone('clavicle_L', bChest, [0.090, 0.016, -0.004]);
  const bUpperArmL = regBone('upper_arm_L', bClavL, [0.092, -0.030, 0], [-0.14, 0.10, 0.72]);
  const bForearmL  = regBone('forearm_L', bUpperArmL, [0, -0.27, 0], [-0.20, -0.08, 0.54]);
  const bHandL     = regBone('hand_L', bForearmL, [0, -0.24, 0], [0.06, 0.0, -0.18]);
  const bStaff     = regBone('staff_ctrl', bHandL, [0.0, -0.05, 0.02], [0.04, 0.0, -1.16]);

  // Complete Visible Lower Body — Asymmetric Floating Leg & Bare Foot Posture (exact image_b470d595.png!)
  // Viewer-left leg (thigh_R): extended downward, graceful curve, exposed bare floating foot & 5 toes
  const bThighR    = regBone('thigh_R', bPelvis, [-0.095, -0.04, 0.02], [-0.08, 0.05, 0.04]);
  const bCalfR     = regBone('calf_R', bThighR, [0, -0.39, 0], [0.16, 0, -0.02]);
  const bFootR     = regBone('foot_R', bCalfR, [0, -0.37, 0], [0.56, 0.06, 0.03]);
  const bToeR      = regBone('toe_R', bFootR, [0, -0.034, 0.102], [0.16, 0, 0]);

  // Viewer-right leg (thigh_L): softly bent knee, elevated +7cm higher, arched bare floating foot & 5 toes
  const bThighL    = regBone('thigh_L', bPelvis, [0.098, -0.04, 0.04], [-0.26, -0.06, -0.03]);
  const bCalfL     = regBone('calf_L', bThighL, [0, -0.39, 0], [0.36, 0, 0.03]);
  const bFootL     = regBone('foot_L', bCalfL, [0, -0.37, 0], [0.44, -0.06, -0.03]);
  const bToeL      = regBone('toe_L', bFootL, [0, -0.034, 0.102], [0.14, 0, 0]);

  // High-Slit Dress Panel Bones (Center hanging tab + Side-Hip Slit Panels + Rear Panels)
  const bSkirtCtr  = regBone('skirt_center_tab', bPelvis, [-0.005, -0.01, 0.125], [-0.04, 0.02, -0.02]);
  const bSkirtL    = regBone('skirt_slit_L', bPelvis, [0.14, -0.01, 0.07], [-0.05, 0.42, 0.24]);
  const bSkirtR    = regBone('skirt_slit_R', bPelvis, [-0.14, -0.01, 0.07], [-0.05, -0.42, -0.24]);
  const bSkirtSideL= regBone('skirt_side_L', bPelvis, [0.16, -0.02, -0.03], [0.06, 1.15, 0.24]);
  const bSkirtSideR= regBone('skirt_side_R', bPelvis, [-0.16, -0.02, -0.03], [0.06, -1.15, -0.24]);
  const bSkirtBack = regBone('skirt_back', bPelvis, [0, -0.02, -0.12], [0.14, Math.PI, 0]);

  // Sculpted Translucent Crystalline Ice Angel Wings (mounted cleanly at upper-mid back BELOW bare shoulders!)
  const bCapeL     = regBone('cape_L', bChest, [0.095, -0.02, -0.11], [0.06, -0.18, 0.08]);
  const bCapeC     = regBone('cape_C', bChest, [0.0, -0.06, -0.12], [0.10, 0.0, 0.0]);
  const bCapeR     = regBone('cape_R', bChest, [-0.095, -0.02, -0.11], [0.06, 0.18, -0.08]);
  const bCapeOuter = regBone('cape_outer_sweep', bCapeR, [-0.46, 0.24, -0.08], [0.02, 0.14, -0.06]);
  const bWingOuterL= regBone('wing_outer_L', bCapeL, [0.46, 0.24, -0.08], [0.02, -0.14, 0.06]);

  /* --- 18 STABLE DYNAMIC SOCKETS --- */
  regSocket('root',              bRoot,      [0, 0, 0]);
  regSocket('ground_anchor',     bRoot,      [0, 0, 0]);
  regSocket('shadow_anchor',     bRoot,      [0, 0.004, 0]);
  regSocket('pedestal_apex',     bPedestal,  [0, 0.42, -0.02]);
  regSocket('chest_core',        bChest,     [0, -0.05, 0.14]);
  regSocket('head',              bHead,      [0, 0.05, 0]);
  regSocket('eyes_center',       bHead,      [0, 0.032, 0.11]);
  regSocket('shoulder_L',        bUpperArmL, [0, -0.02, 0]);
  regSocket('shoulder_R',        bUpperArmR, [0, -0.02, 0]);
  regSocket('left_hand',         bHandL,     [0, -0.04, 0.02]);
  regSocket('right_hand',        bHandR,     [0, -0.05, 0.02]);
  regSocket('staff_grip',        bStaff,     [0, 0, 0]);
  regSocket('staff_secondary',   bStaff,     [0, -0.26, 0]);
  regSocket('staff_crystal_core',bStaff,     [0, 0.68, 0]);
  regSocket('STAFF_TIP',         bStaff,     [0, 0.88, 0]); // Official Frost Bolt Release Socket!
  regSocket('left_foot_toe',     bToeL,      [0, -0.01, 0.03]);
  regSocket('right_foot_toe',    bToeR,      [0, -0.01, 0.03]);
  regSocket('cape_sweep_tip',    bCapeOuter, [-0.14, -0.45, -0.04]);

  /* ==========================================================================
   * GEOMETRY CONSTRUCTION — EVERY IDENTITY-CRITICAL DETAIL OF image_b470d595.png
   * ========================================================================== */

  // 1. ORIGINAL ICE PEDESTAL MOUND & FLANKING SHARDS (EXACT CLOSED-BASELINE MOUND, MIDDLE WHITE SPIKE REMOVED)
  const iceSlabGeo = new THREE.CylinderGeometry(0.68, 0.76, 0.11, 10);
  iceSlabGeo.scale(1.18, 1.0, 0.74);
  const iceSlab = makePart(iceSlabGeo, 'ice_pedestal', 'ice_pedestal', 'frost_pedestal_slab');
  iceSlab.position.set(0, 0.055, 0);
  addMesh(bPedestal, iceSlab);

  // Top faceted ice plateau highlight
  const iceTopGeo = new THREE.CylinderGeometry(0.60, 0.66, 0.04, 9);
  iceTopGeo.scale(1.15, 1.0, 0.70);
  const iceTop = makePart(iceTopGeo, 'cloth_trim', 'ice_pedestal', 'frost_pedestal_top_frost');
  iceTop.position.set(0, 0.115, 0);
  addMesh(bPedestal, iceTop);

  // (Middle white spike frost_pedestal_center_spire intentionally removed so her bare feet float cleanly above the mound!)

  // Flanking pedestal ice shards (exact left & right shards from closed baseline)
  const pedSpireSpecs = [
    [-0.64, 0.08, 0.10, 0.10, 0.07, 0.24, -0.08, 0.04],
    [-0.48, 0.09, -0.14, 0.08, 0.05, 0.19, -0.04, -0.04],
    [0.64,  0.08, 0.10, 0.10, 0.07, 0.25, 0.08, 0.03],
    [0.24,  0.10, -0.14, 0.10, 0.07, 0.24, 0.06, -0.04],
    [-0.22, 0.10, -0.14, 0.11, 0.08, 0.26, -0.06, -0.03]
  ];
  pedSpireSpecs.forEach((s, i) => {
    const sp = makePart(createCrystalSpire(s[3], s[4], s[5], 5, s[6], s[7]), 'crystal', 'ice_pedestal', `frost_pedestal_shard_${i}`);
    sp.position.set(s[0], s[1], s[2]);
    addMesh(bPedestal, sp);
  });

  // 2. PELVIS & SEAMLESS HOURGLASS DEEP ROYAL-NAVY CORSET BODICE (Zero Waist Gap!)
  const pelvisGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, -0.09),
    new THREE.Vector2(0.146, -0.04),
    new THREE.Vector2(0.160, 0.02),
    new THREE.Vector2(0.132, 0.10),
    new THREE.Vector2(0.118, 0.16),
    new THREE.Vector2(0.01, 0.17)
  ], 20);
  pelvisGeo.scale(1.06, 1.0, 0.80);
  addMesh(bPelvis, makePart(pelvisGeo, 'cloth_deep', 'bodice', 'frost_pelvis_base'));

  // Ornate angled silver waist/hip piping hugging the bodice-to-dress seam cleanly
  const hipBelt = makePart(new THREE.TorusGeometry(0.150, 0.013, 8, 24), 'cloth_trim', 'dress_trim', 'frost_hip_silver_belt');
  hipBelt.rotation.x = Math.PI / 2;
  hipBelt.scale.set(1.06, 0.82, 1.0);
  hipBelt.position.set(0, 0.03, 0);
  addMesh(bPelvis, hipBelt);

  // 2B. SCULPTED STYLIZED UPPER-TORSO ANATOMY (Visible Neck, Trapezius Slopes, Collarbones, Bare Shoulder Caps & Upper Chest!)
  // Continuous anatomical torso & waist core inside the dress so BODY_ONLY view shows a seamless full-body silhouette!
  const innerBodyCoreGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, -0.09),
    new THREE.Vector2(0.132, -0.04),
    new THREE.Vector2(0.138, 0.04),
    new THREE.Vector2(0.104, 0.14),
    new THREE.Vector2(0.112, 0.24),
    new THREE.Vector2(0.132, 0.34),
    new THREE.Vector2(0.01, 0.36)
  ], 22);
  innerBodyCoreGeo.scale(1.02, 1.0, 0.72);
  addMesh(bPelvis, makePart(innerBodyCoreGeo, 'skin', 'FROST_UPPER_CHEST', 'frost_inner_anatomical_torso'));

  // Exposed sculpted upper chest & ribcage (slightly slimmer in Z so sculpted collarbones sit cleanly on the front surface!)
  const upperTorsoGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, -0.17),
    new THREE.Vector2(0.116, -0.12),
    new THREE.Vector2(0.142, -0.04),
    new THREE.Vector2(0.136, 0.015),
    new THREE.Vector2(0.104, 0.052),
    new THREE.Vector2(0.056, 0.086),
    new THREE.Vector2(0.01, 0.098)
  ], 24);
  upperTorsoGeo.scale(1.06, 1.0, 0.64);
  const upperChestMesh = makePart(upperTorsoGeo, 'skin', 'FROST_UPPER_CHEST', 'frost_upper_chest_exposed');
  upperChestMesh.position.set(0, -0.012, -0.004);
  addMesh(bChest, upperChestMesh);

  // Smooth non-explicit stylized chest taper blending cleanly into the lowered bodice
  [-1, 1].forEach(s => {
    const chestBlend = makePart(new THREE.SphereGeometry(0.064, 14, 12), 'skin', 'FROST_UPPER_CHEST', `frost_upper_chest_contour_${s > 0 ? 'L' : 'R'}`);
    chestBlend.scale.set(1.04, 0.76, 0.56);
    chestBlend.position.set(s * 0.056, -0.098, 0.044);
    addMesh(bChest, chestBlend);
  });

  // Left & Right Collarbones & Bare Shoulder Caps (cleanly proud on the front torso surface so BOTH read in 3D & ASCII!)
  [-1, 1].forEach(s => {
    const suf = s > 0 ? 'L' : 'R';
    const semCollar = s > 0 ? 'FROST_COLLARBONE_LEFT' : 'FROST_COLLARBONE_RIGHT';
    const semCap = s > 0 ? 'FROST_SHOULDER_CAP_LEFT' : 'FROST_SHOULDER_CAP_RIGHT';
    const parentClav = s > 0 ? bClavL : bClavR;
    const parentArm = s > 0 ? bUpperArmL : bUpperArmR;

    // Smooth trapezius & pectoral-to-shoulder bridge (pure skin, connects neck cleanly to bare shoulder cap with zero notch)
    const trapPts = [
      new THREE.Vector3(-s * 0.052, 0.046, -0.012),
      new THREE.Vector3(-s * 0.005, 0.018, -0.006),
      new THREE.Vector3(s * 0.048, -0.010, -0.002),
      new THREE.Vector3(s * 0.090, -0.028, 0.002)
    ];
    addMesh(parentClav, makePart(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trapPts), 14, 0.042, 12, false),
      'skin', semCap, `frost_shoulder_slope_${suf}`
    ));

    // Sculpted clavicle bone highlight ridge sitting cleanly on the front surface of the upper chest!
    // (In bClav space, sternum is at x = -s*0.090, shoulder cap is at x = +s*0.092)
    const clavPts = [
      new THREE.Vector3(-s * 0.072, -0.016, 0.078),
      new THREE.Vector3(-s * 0.022, -0.005, 0.080),
      new THREE.Vector3(s * 0.032, 0.003, 0.064),
      new THREE.Vector3(s * 0.078, -0.006, 0.034)
    ];
    addMesh(parentClav, makePart(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(clavPts), 16, 0.018, 10, false),
      'skin', semCollar, `frost_collarbone_${suf}`,
      { overrideColor: '#f5f3ff', shadowColorHex: '#9294bd', hiColorHex: '#ffffff' }
    ));

    // Sculpted shadow crease directly beneath each collarbone for unmistakable visual definition in unlit & desaturated renders!
    const creasePts = [
      new THREE.Vector3(-s * 0.068, -0.035, 0.077),
      new THREE.Vector3(-s * 0.016, -0.024, 0.078),
      new THREE.Vector3(s * 0.034, -0.016, 0.062),
      new THREE.Vector3(s * 0.074, -0.022, 0.032)
    ];
    addMesh(parentClav, makePart(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(creasePts), 14, 0.012, 8, false),
      'skin', semCollar, `frost_collarbone_crease_${suf}`,
      { overrideColor: '#a2a5cf', shadowColorHex: '#787ba8', hiColorHex: '#cfd0ec' }
    ));

    // Uncovered Bare Rounded Shoulder Cap (Deltoid ball smoothly blending shoulder slope into bare upper arm)
    const capGeo = new THREE.SphereGeometry(0.056, 16, 14);
    capGeo.scale(1.06, 1.02, 0.92);
    const capMesh = makePart(capGeo, 'skin', semCap, `frost_shoulder_cap_${suf}`);
    capMesh.position.set(-s * 0.006, 0.002, 0.0);
    addMesh(parentArm, capMesh);
  });

  // 2C. OPEN-NECKLINE DEEP ROYAL-NAVY CORSET BODICE (Rises cleanly up to the bottom of the collarbone shadow creases!)
  const bodiceGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, -0.10),
    new THREE.Vector2(0.132, -0.06),
    new THREE.Vector2(0.112, 0.02),
    new THREE.Vector2(0.126, 0.10),
    new THREE.Vector2(0.146, 0.195),
    new THREE.Vector2(0.148, 0.236),
    new THREE.Vector2(0.136, 0.248),
    new THREE.Vector2(0.01, 0.252)
  ], 22);
  bodiceGeo.scale(1.06, 1.0, 0.78);
  addMesh(bSpine1, makePart(bodiceGeo, 'cloth_deep', 'bodice', 'frost_corset_bodice'));

  // Structured Open Sweetheart Bodice Cups & Crisp Silver Top Rim sitting right below the collarbone creases!
  [-1, 1].forEach(s => {
    const suf = s > 0 ? 'L' : 'R';
    // Contoured dress bodice front rise meeting the bottom of the collarbone shadow creases, dipping softly at center
    const cupPts = [
      [0.0, -0.068],
      [s * 0.048, -0.034],
      [s * 0.112, -0.030],
      [s * 0.146, -0.056],
      [s * 0.130, -0.165],
      [0.0, -0.172]
    ];
    const cupMesh = makePart(createExtrudedPlate(cupPts, 0.028, 0.006), 'cloth_deep', 'FROST_OPEN_NECKLINE', `frost_open_bodice_front_${suf}`);
    cupMesh.position.set(0, 0.0, 0.094);
    cupMesh.rotation.y = s * -0.18;
    addMesh(bChest, cupMesh);

    // Crisp Silver Dress Bodice Top Edge tracing the open sweetheart neckline directly beneath the collarbone creases!
    const rimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.064, 0.126),
      new THREE.Vector3(s * 0.052, -0.030, 0.122),
      new THREE.Vector3(s * 0.114, -0.028, 0.103),
      new THREE.Vector3(s * 0.150, -0.054, 0.050),
      new THREE.Vector3(s * 0.142, -0.068, -0.055),
      new THREE.Vector3(0, -0.072, -0.095)
    ]);
    addMesh(bChest, makePart(new THREE.TubeGeometry(rimCurve, 20, 0.0175, 8, false), 'cloth_trim', 'FROST_BODICE_TOP_EDGE', `frost_bodice_top_edge_${suf}`));
  });

  // Silver V-chevron embroidery framing the waist of the royal-blue corset (cleanly above hip belt)
  [-1, 1].forEach(s => {
    const vPip = makePart(createExtrudedPlate([[0, 0], [s * 0.015, 0], [s * 0.088, 0.135], [s * 0.072, 0.145]], 0.010, 0.003), 'cloth_trim', 'dress_trim', `frost_bodice_silver_V_${s > 0 ? 'L' : 'R'}`);
    vPip.position.set(0, 0.052, 0.124);
    addMesh(bSpine1, vPip);
  });

  // 3. CRIMSON RIBBON BOW, COMPACT TAILS & SAPPHIRE CHEST ORB — MOUNTED RIGHT AT THE RAISED UPPER CORSET!
  [-1, 1].forEach(s => {
    const loopShape = [
      [0, 0.005],
      [s * 0.072, 0.036],
      [s * 0.114, 0.018],
      [s * 0.104, -0.020],
      [s * 0.054, -0.024],
      [0, -0.007]
    ];
    const bowLoop = makePart(createExtrudedPlate(loopShape, 0.018, 0.005), 'ribbon_crimson', 'ribbon_brooch', `frost_bow_loop_${s > 0 ? 'L' : 'R'}`);
    bowLoop.position.set(0, -0.062, 0.128);
    bowLoop.rotation.y = s * -0.18;
    addMesh(bChest, bowLoop);

    const trimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.056, 0.140),
      new THREE.Vector3(s * 0.070, -0.028, 0.132),
      new THREE.Vector3(s * 0.110, -0.046, 0.114),
      new THREE.Vector3(s * 0.098, -0.080, 0.116)
    ]);
    addMesh(bChest, makePart(new THREE.TubeGeometry(trimCurve, 12, 0.0055, 6, false), 'cloth_trim', 'ribbon_brooch', `frost_bow_trim_${s > 0 ? 'L' : 'R'}`));
  });

  // Compact crimson ribbon tails framing the sapphire orb cleanly within the corset (stopping well above the waist/skirt!)
  const tailL = makePart(createExtrudedPlate([[-0.020, 0], [0.020, 0], [0.025, -0.125], [-0.014, -0.115]], 0.011, 0.003), 'ribbon_crimson', 'ribbon_brooch', 'frost_ribbon_tail_L');
  tailL.position.set(-0.042, -0.072, 0.136);
  tailL.rotation.z = -0.05;
  addMesh(bChest, tailL);
  const tailLBorder = makePart(createExtrudedPlate([[-0.024, 0.003], [0.024, 0.003], [0.029, -0.130], [-0.018, -0.120]], 0.006, 0.002), 'cloth_trim', 'ribbon_brooch', 'frost_ribbon_tail_L_edge');
  tailLBorder.position.set(-0.042, -0.072, 0.132);
  tailLBorder.rotation.z = -0.05;
  addMesh(bChest, tailLBorder);

  const tailR = makePart(createExtrudedPlate([[-0.016, 0], [0.016, 0], [0.026, -0.105], [0.001, -0.098]], 0.011, 0.003), 'ribbon_crimson', 'ribbon_brooch', 'frost_ribbon_tail_R');
  tailR.position.set(0.046, -0.072, 0.130);
  tailR.rotation.z = 0.11;
  addMesh(bChest, tailR);

  // Spherical Sapphire-Ice Chest Brooch Orb + Gold Teardrop Pendant centered cleanly on the upper-mid corset!
  const chestOrb = makePart(new THREE.SphereGeometry(0.038, 14, 12), 'crystal', 'ribbon_brooch', 'frost_chest_crystal_orb');
  chestOrb.scale.set(1.0, 1.02, 0.68);
  chestOrb.position.set(0.004, -0.104, 0.132);
  addMesh(bChest, chestOrb);

  const chestDrop = makePart(createCrystalSpire(0.013, 0.015, 0.038, 5), 'gold', 'ribbon_brooch', 'frost_chest_gold_drop');
  chestDrop.rotation.x = Math.PI;
  chestDrop.position.set(0.004, -0.138, 0.134);
  addMesh(bChest, chestDrop);

  // 4. PAULDRONS, SHOULDER ARMOUR, COLLAR FUR & SHOULDER SPIRES — PERMANENTLY REMOVED (FROST_BARE_SHOULDERS_OPEN_NECKLINE)
  // (Zero pauldron, shoulder armour, collar fur, neck guard, or shoulder spire geometry in normal Frost!)

  // 5. EXPOSED NECK, SCULPTED FACE, EYES, WAVY BLONDE HAIR & 7-SPIRE CRYSTALLINE CROWN
  // Full unobstructed neck column connecting chin cleanly down into upper chest & trapezius slopes (NO high collar choker!)
  const neckGeo = createAnatomicalLimb([[0.02, 0.046], [0.45, 0.043], [0.85, 0.052], [1.0, 0.062]], 0.17, 16);
  const neckMesh = makePart(neckGeo, 'skin', 'FROST_NECK', 'frost_neck');
  neckMesh.position.set(0, 0.125, -0.002);
  addMesh(bNeck, neckMesh);

  // Sculpted female head (ovoid chin, cheekbones, forehead)
  const headGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.092),
    new THREE.Vector2(0.042, -0.074),
    new THREE.Vector2(0.078, -0.026),
    new THREE.Vector2(0.092, 0.038),
    new THREE.Vector2(0.089, 0.104),
    new THREE.Vector2(0.060, 0.146),
    new THREE.Vector2(0.002, 0.160)
  ], 20);
  headGeo.scale(0.92, 1.0, 1.05);
  addMesh(bHead, makePart(headGeo, 'face', 'head_face', 'frost_head_sculpt'));

  // Nose bridge & tip
  const noseGeo = new THREE.ConeGeometry(0.013, 0.038, 4);
  noseGeo.rotateX(Math.PI * 0.44);
  const nose = makePart(noseGeo, 'face', 'head_face', 'frost_nose');
  nose.position.set(0, 0.014, 0.098);
  addMesh(bHead, nose);

  // Sculpted lips
  const lips = makePart(new THREE.CapsuleGeometry(0.0065, 0.020, 4, 6), 'face', 'head_face', 'frost_lips', { overrideColor: '#c79cc4' });
  lips.rotation.z = Math.PI / 2;
  lips.position.set(0, -0.030, 0.088);
  addMesh(bHead, lips);

  // Glacial-blue eyes + sculpted arched brows
  [-0.031, 0.031].forEach((ex, idx) => {
    const sgn = idx === 0 ? -1 : 1;
    const eye = makePart(new THREE.SphereGeometry(0.013, 10, 8), 'eye_iris', 'head_face', `frost_eye_${idx === 0 ? 'R' : 'L'}`);
    eye.scale.set(1.28, 0.72, 0.60);
    eye.position.set(ex, 0.032, 0.092);
    addMesh(bHead, eye);

    const brow = makePart(new THREE.CapsuleGeometry(0.004, 0.024, 3, 5), 'hair', 'head_face', `frost_brow_${idx === 0 ? 'R' : 'L'}`, { overrideColor: '#96876d' });
    brow.rotation.z = Math.PI / 2 + sgn * -0.14;
    brow.position.set(ex, 0.050, 0.094);
    addMesh(bHead, brow);
  });

  // Forehead Sapphire Bindi Jewel (clearly exposed below center-parted hairline!)
  const fGem = makePart(new THREE.OctahedronGeometry(0.014, 0), 'crystal', 'crown', 'frost_forehead_gem');
  fGem.scale.set(0.75, 1.35, 0.6);
  fGem.position.set(0, 0.072, 0.097);
  addMesh(bHead, fGem);

  // Wavy Pale-Blonde Hair (high center-parted crown cap leaving forehead & eyes fully visible!)
  const hairCap = makePart(new THREE.SphereGeometry(0.100, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), 'hair', 'hair', 'frost_hair_cap');
  hairCap.scale.set(1.00, 1.04, 1.08);
  hairCap.position.set(0, 0.054, -0.026);
  hairCap.rotation.x = -0.26;
  addMesh(bHead, hairCap);

  [-1, 1].forEach(s => {
    const lockBone = s > 0 ? bHairL : bHairR;
    // Side locks curve cleanly behind jaw and tuck behind upper back so bare shoulders, neck & collarbones remain 100% open!
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * -0.008, 0.052, 0.018),
      new THREE.Vector3(s * 0.016, -0.03, -0.006),
      new THREE.Vector3(s * 0.024, -0.11, -0.034),
      new THREE.Vector3(s * 0.014, -0.19, -0.054)
    ]);
    addMesh(lockBone, makePart(new THREE.TubeGeometry(c, 14, 0.020, 8, false), 'hair', 'hair', `frost_hair_side_lock_${s > 0 ? 'L' : 'R'}`));
  });
  addMesh(bHairBack1, makePart(createAnatomicalLimb([[0.05, 0.076], [0.5, 0.082], [0.95, 0.068]], 0.19, 12, 1.12, 0.50), 'hair', 'hair', 'frost_hair_rear_01'));
  addMesh(bHairBack2, makePart(createAnatomicalLimb([[0.05, 0.068], [0.5, 0.054], [0.98, 0.018]], 0.18, 10, 1.06, 0.44), 'hair', 'hair', 'frost_hair_rear_02'));

  // Graceful Crystalline Ice Crown (+100% height vs ultra-small pass, keeping slender delicate spires!)
  const tiara = makePart(new THREE.TorusGeometry(0.094, 0.0095, 8, 24), 'gold', 'crown', 'frost_crown_gold_band');
  tiara.rotation.x = Math.PI * 0.46;
  tiara.scale.set(0.96, 1.05, 1.0);
  addMesh(bCrown, tiara);

  const crownSpires = [
    { a: 0.0,   h: 0.270, r: 0.021, tX: -0.06, tZ: 0.0,   mat: 'crystal' },
    { a: 0.31,  h: 0.210, r: 0.017, tX: -0.04, tZ: -0.26, mat: 'ice_cape' },
    { a: -0.31, h: 0.210, r: 0.017, tX: -0.04, tZ: 0.26,  mat: 'ice_cape' },
    { a: 0.65,  h: 0.176, r: 0.015, tX: -0.02, tZ: -0.50, mat: 'crystal' },
    { a: -0.65, h: 0.176, r: 0.015, tX: -0.02, tZ: 0.50,  mat: 'crystal' },
    { a: 0.98,  h: 0.124, r: 0.012, tX: 0.02,  tZ: -0.72, mat: 'ice_cape' },
    { a: -0.98, h: 0.124, r: 0.012, tX: 0.02,  tZ: 0.72,  mat: 'ice_cape' }
  ];
  crownSpires.forEach((sp, i) => {
    const m = makePart(createCrystalSpire(sp.r * 0.76, sp.r, sp.h, 5), sp.mat, 'crown', `frost_crown_spire_${i}`);
    m.position.set(Math.sin(sp.a) * 0.086, 0.003, Math.cos(sp.a) * 0.070 - 0.012);
    m.rotation.set(sp.tX, sp.a * 0.32, sp.tZ);
    addMesh(bCrown, m);
  });

  // 6. RIGHT ARM (VIEWER-LEFT) — GRACEFUL CHANNELING ARM, FUR CUFF, COILED GOLD BRACER & 5-FINGER HAND
  addMesh(bUpperArmR, makePart(createAnatomicalLimb([[0.05, 0.048], [0.5, 0.042], [0.95, 0.036]], 0.27, 12), 'skin', 'right_arm', 'frost_upper_arm_R'));
  addMesh(bForearmR, makePart(createAnatomicalLimb([[0.05, 0.040], [0.5, 0.035], [0.95, 0.030]], 0.24, 12), 'armour_primary', 'right_arm', 'frost_forearm_sleeve_R'));
  // White fur elbow cuff + coiled gold bracer rings
  const furCuffR = makePart(new THREE.TorusGeometry(0.042, 0.015, 7, 14), 'fur_trim', 'right_arm', 'frost_elbow_fur_R');
  furCuffR.rotation.x = Math.PI / 2;
  furCuffR.position.set(0, -0.02, 0);
  addMesh(bForearmR, furCuffR);
  [-0.08, -0.14, -0.20].forEach((gy, i) => {
    const coil = makePart(new THREE.TorusGeometry(0.038 - i * 0.002, 0.009, 6, 14), 'gold', 'right_arm', `frost_gold_coil_R_${i}`);
    coil.rotation.x = Math.PI * 0.44;
    coil.position.set(0, gy, 0);
    addMesh(bForearmR, coil);
  });
  // Right hand palm + thumb + 4 sculpted fingers
  const palmGeo = new THREE.SphereGeometry(0.034, 10, 8);
  palmGeo.scale(0.86, 1.18, 0.56);
  const palmR = makePart(palmGeo, 'skin', 'right_hand', 'frost_palm_R');
  palmR.position.set(0, -0.035, 0.005);
  addMesh(bHandR, palmR);
  for (let fi = 0; fi < 4; fi++) {
    const fg = makePart(new THREE.CapsuleGeometry(0.0065, 0.040, 3, 5), 'skin', 'right_hand', `frost_finger_R_${fi}`);
    const sx = (fi - 1.5) * 0.016;
    fg.position.set(sx, -0.082, 0.010);
    fg.rotation.set(0.18, 0, sx * 2.2);
    addMesh(bHandR, fg);
  }
  const thumbR = makePart(new THREE.CapsuleGeometry(0.007, 0.030, 3, 5), 'skin', 'right_hand', 'frost_thumb_R');
  thumbR.position.set(0.028, -0.052, 0.018);
  thumbR.rotation.set(0.25, 0, 0.55);
  addMesh(bHandR, thumbR);

  // 7. LEFT ARM (VIEWER-RIGHT) — EXTENDED GAUNTLET ARM & GRIPPING HAND ON CRYSTAL STAFF
  addMesh(bUpperArmL, makePart(createAnatomicalLimb([[0.05, 0.048], [0.5, 0.042], [0.95, 0.036]], 0.27, 12), 'skin', 'left_arm', 'frost_upper_arm_L'));
  addMesh(bForearmL, makePart(createAnatomicalLimb([[0.05, 0.041], [0.5, 0.036], [0.95, 0.031]], 0.24, 12), 'armour_primary', 'left_arm', 'frost_forearm_gauntlet_L'));
  const furCuffL = makePart(new THREE.TorusGeometry(0.042, 0.014, 7, 14), 'fur_trim', 'left_arm', 'frost_elbow_fur_L');
  furCuffL.rotation.x = Math.PI / 2;
  furCuffL.position.set(0, -0.02, 0);
  addMesh(bForearmL, furCuffL);
  [-0.10, -0.18].forEach((gy, i) => {
    const band = makePart(new THREE.TorusGeometry(0.038, 0.009, 6, 14), 'gold', 'left_arm', `frost_gauntlet_gold_L_${i}`);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, gy, 0);
    addMesh(bForearmL, band);
  });
  const palmL = makePart(palmGeo.clone(), 'skin', 'left_hand', 'frost_palm_L');
  palmL.position.set(0, -0.036, 0.008);
  addMesh(bHandL, palmL);
  // Curled gripping fingers wrapping directly around the staff grip shaft!
  for (let fi = 0; fi < 4; fi++) {
    const fg = makePart(new THREE.CapsuleGeometry(0.007, 0.034, 3, 5), 'skin', 'left_hand', `frost_grip_finger_L_${fi}`);
    fg.position.set((fi - 1.5) * 0.015, -0.062, 0.026);
    fg.rotation.set(1.15, 0, 0);
    addMesh(bHandL, fg);
  }
  const thumbL = makePart(new THREE.CapsuleGeometry(0.0075, 0.028, 3, 5), 'skin', 'left_hand', 'frost_grip_thumb_L');
  thumbL.position.set(-0.024, -0.048, 0.026);
  thumbL.rotation.set(0.65, 0, -0.75);
  addMesh(bHandL, thumbL);

  // 8. TALL ORNATE BLUE/GOLD CRYSTAL STAFF (Held in Left Hand — Primary Release Instrument!)
  // Lower thick gold shaft + sculpted heavy gold finial pommel (exact image_b470d595.png!)
  const goldShaft = makePart(new THREE.CylinderGeometry(0.025, 0.023, 0.62, 12), 'gold', 'staff_shaft_gold', 'frost_staff_gold_shaft');
  goldShaft.position.set(0, -0.44, 0);
  addMesh(bStaff, goldShaft);

  const goldCollarMid = makePart(new THREE.CylinderGeometry(0.034, 0.028, 0.075, 12), 'gold', 'staff_shaft_gold', 'frost_staff_gold_collar_mid');
  goldCollarMid.position.set(0, -0.14, 0);
  addMesh(bStaff, goldCollarMid);

  const goldPommel = makePart(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.14),
    new THREE.Vector2(0.056, -0.09),
    new THREE.Vector2(0.048, -0.04),
    new THREE.Vector2(0.024, 0.02),
    new THREE.Vector2(0.034, 0.07),
    new THREE.Vector2(0.024, 0.11)
  ], 12), 'gold', 'staff_shaft_gold', 'frost_staff_gold_pommel');
  goldPommel.position.set(0, -0.76, 0);
  addMesh(bStaff, goldPommel);

  // Dark metallic grip section right inside Frost's left hand!
  const gripShaft = makePart(new THREE.CylinderGeometry(0.023, 0.024, 0.42, 12), 'staff_grip', 'staff_shaft_gold', 'frost_staff_grip_shaft');
  gripShaft.position.set(0, 0.06, 0);
  addMesh(bStaff, gripShaft);

  // Ornate crystalline-wrapped upper staff neck + ice branches
  const upperWrap = makePart(createCrystalSpire(0.044, 0.064, 0.34, 6), 'staff_grip', 'staff_crystal', 'frost_staff_crystal_neck');
  upperWrap.position.set(0, 0.24, 0);
  addMesh(bStaff, upperWrap);

  const neckGoldRing = makePart(new THREE.TorusGeometry(0.048, 0.012, 6, 12), 'gold', 'staff_shaft_gold', 'frost_staff_neck_gold');
  neckGoldRing.rotation.x = Math.PI / 2;
  neckGoldRing.position.set(0, 0.50, 0);
  addMesh(bStaff, neckGoldRing);

  // Jagged sapphire crystal cradle prongs framing the luminous golden-ice core orb!
  const staffProngSpecs = [
    { x: -0.06, y: 0.48, z: 0.0,  r: 0.038, h: 0.34, rx: 0.0,  rz: 0.38 },
    { x: 0.06,  y: 0.48, z: 0.0,  r: 0.040, h: 0.38, rx: 0.0,  rz: -0.44 },
    { x: 0.0,   y: 0.50, z: -0.05,r: 0.034, h: 0.32, rx: -0.32,rz: 0.0 },
    { x: -0.04, y: 0.66, z: 0.02, r: 0.032, h: 0.24, rx: 0.06, rz: -0.18 },
    { x: 0.04,  y: 0.66, z: 0.02, r: 0.032, h: 0.24, rx: 0.06, rz: 0.18 }
  ];
  staffProngSpecs.forEach((p, i) => {
    const pr = makePart(createCrystalSpire(p.r * 0.72, p.r, p.h, 5), i % 2 === 0 ? 'crystal' : 'ice_cape', 'staff_crystal', `frost_staff_prong_${i}`);
    pr.position.set(p.x, p.y, p.z);
    pr.rotation.set(p.rx, i * 0.4, p.rz);
    addMesh(bStaff, pr);
  });

  // Glowing-tinted Golden-Ice Core Orb nested in the crystal head + crown apex ring
  const staffOrb = makePart(new THREE.SphereGeometry(0.068, 16, 14), 'staff_orb_core', 'staff_crystal', 'frost_staff_core_orb');
  staffOrb.position.set(0, 0.69, 0.01);
  addMesh(bStaff, staffOrb);

  const staffCrownArch = makePart(new THREE.TorusGeometry(0.095, 0.020, 6, 14), 'crystal', 'staff_crystal', 'frost_staff_crystal_halo');
  staffCrownArch.position.set(0, 0.71, 0);
  addMesh(bStaff, staffCrownArch);

  const staffTipSpire = makePart(createCrystalSpire(0.030, 0.036, 0.15, 5), 'ice_cape', 'staff_crystal', 'frost_staff_tip_apex');
  staffTipSpire.position.set(0, 0.77, 0);
  addMesh(bStaff, staffTipSpire);

  // 9. COMPLETE VISIBLE LEGS & EXPOSED FLOATING BARE FEET WITH 5 ARTICULATED TOES EACH!
  const buildVisibleLegAndFoot = (thighB, calfB, footB, toeB, suf) => {
    // Anatomically sculpted thigh (rounded hip -> tapered knee)
    addMesh(thighB, makePart(
      createAnatomicalLimb([[0.03, 0.088], [0.25, 0.082], [0.60, 0.068], [0.88, 0.052], [0.98, 0.048]], 0.40, 16, 0.96, 1.04),
      'skin', 'visible_legs', `frost_thigh_${suf}`
    ));
    // Sculpted knee cap
    const knee = makePart(new THREE.SphereGeometry(0.047, 12, 10), 'skin', 'visible_legs', `frost_knee_${suf}`);
    knee.scale.set(0.92, 1.02, 0.94);
    addMesh(calfB, knee);

    // Tapered calf muscle -> slim ankle
    addMesh(calfB, makePart(
      createAnatomicalLimb([[0.04, 0.048], [0.30, 0.054], [0.62, 0.042], [0.88, 0.028], [0.98, 0.026]], 0.38, 16, 0.92, 1.02),
      'skin', 'visible_legs', `frost_calf_${suf}`
    ));

    // Exposed bare foot — sculpted heel, arched instep, forefoot (floating cleanly in mid-air!)
    const heel = makePart(new THREE.SphereGeometry(0.027, 10, 8), 'skin', 'floating_feet', `frost_heel_${suf}`);
    heel.position.set(0, -0.020, -0.010);
    addMesh(footB, heel);

    const arch = makePart(new THREE.CapsuleGeometry(0.027, 0.084, 6, 10), 'skin', 'floating_feet', `frost_foot_arch_${suf}`);
    arch.rotation.x = Math.PI * 0.46;
    arch.scale.set(1.06, 0.62, 1.0);
    arch.position.set(0, -0.032, 0.040);
    addMesh(footB, arch);

    // Subtle forefoot ball pad for natural anatomical silhouette
    const forefoot = makePart(new THREE.SphereGeometry(0.029, 10, 8), 'skin', 'floating_feet', `frost_forefoot_${suf}`);
    forefoot.scale.set(1.22, 0.54, 0.88);
    forefoot.position.set(0, -0.036, 0.082);
    addMesh(footB, forefoot);

    // 5 clearly defined, fanned individually sculpted toes on each exposed floating bare foot!
    const toeSpecs = [
      { x: (suf === 'L' ? -0.026 : 0.026),  r: 0.0096, len: 0.028, z: 0.014, ry: (suf === 'L' ? -0.08 : 0.08) }, // Big toe (inner)
      { x: (suf === 'L' ? -0.010 : 0.010),  r: 0.0076, len: 0.027, z: 0.016, ry: (suf === 'L' ? -0.03 : 0.03) },
      { x: (suf === 'L' ?  0.004 : -0.004), r: 0.0070, len: 0.024, z: 0.012, ry: 0.0 },
      { x: (suf === 'L' ?  0.017 : -0.017), r: 0.0064, len: 0.020, z: 0.007, ry: (suf === 'L' ?  0.05 : -0.05) },
      { x: (suf === 'L' ?  0.029 : -0.029), r: 0.0058, len: 0.016, z: 0.001, ry: (suf === 'L' ?  0.10 : -0.10) }  // Little toe
    ];
    toeSpecs.forEach((ts, ti) => {
      const toe = makePart(
        new THREE.CapsuleGeometry(ts.r, ts.len, 5, 8),
        'skin', 'floating_feet', `frost_toe_${suf}_${ti}`,
        {
          overrideColor: ti % 2 === 0 ? '#f0ecff' : '#d8d6f0',
          shadowColorHex: '#8d90ba',
          hiColorHex: '#ffffff'
        }
      );
      toe.rotation.set(Math.PI * 0.46, ts.ry, 0);
      toe.position.set(ts.x, 0.003, ts.z);
      addMesh(toeB, toe);
    });
  };
  buildVisibleLegAndFoot(bThighL, bCalfL, bFootL, bToeL, 'L');
  buildVisibleLegAndFoot(bThighR, bCalfR, bFootR, bToeR, 'R');

  // 10. HIGH-SLIT ROYAL-BLUE & SILVER DRESS (Exact signature panel geometry of image_b470d595.png!)
  // A) Iconic tapered Center-Front Royal-Blue Tab hanging cleanly between exposed thighs down to calves (leaving BOTH bare feet 100% clear!)
  const ctrTab = makePart(
    createCurvedClothStrip(
      v => v < 0.24 ? THREE.MathUtils.lerp(0.22, 0.145, v / 0.24) : THREE.MathUtils.lerp(0.145, 0.032, (v - 0.24) / 0.76),
      v => 0.018 + Math.sin(v * Math.PI * 0.65) * 0.036,
      v => -0.015 * v,
      0.72, 16, 6, 0.005
    ),
    'cloth_primary', 'high_slit_dress', 'frost_dress_center_tab'
  );
  addMesh(bSkirtCtr, ctrTab);

  // Silver-ice embroidered border framing BOTH edges of the center tab
  [-1, 1].forEach(s => {
    const edgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.108, 0.0, 0.040),
      new THREE.Vector3(s * 0.070 - 0.004, -0.19, 0.056),
      new THREE.Vector3(s * 0.044 - 0.010, -0.46, 0.066),
      new THREE.Vector3(s * 0.010 - 0.015, -0.72, 0.054)
    ]);
    addMesh(bSkirtCtr, makePart(new THREE.TubeGeometry(edgeCurve, 18, 0.010, 6, false), 'cloth_trim', 'dress_trim', `frost_center_tab_trim_${s > 0 ? 'L' : 'R'}`));
  });

  // B) Angled Side-Hip High-Slit Panels (part widely above knees to expose BOTH sculpted thighs & calves!)
  [-1, 1].forEach(s => {
    const parentB = s > 0 ? bSkirtL : bSkirtR;
    const suf = s > 0 ? 'L' : 'R';
    const slitPanel = makePart(
      createCurvedClothStrip(
        v => THREE.MathUtils.lerp(0.18, 0.07, Math.pow(v, 0.85)),
        v => 0.02 + v * 0.06,
        v => s * (0.04 + v * 0.14),
        0.58, 12, 5, 0.008
      ),
      'cloth_primary', 'high_slit_dress', `frost_dress_slit_panel_${suf}`
    );
    addMesh(parentB, slitPanel);

    // Crisp silver hem trim along inner slit edge
    const slitEdge = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * -0.02, 0.0, 0.04),
      new THREE.Vector3(s * 0.05, -0.24, 0.066),
      new THREE.Vector3(s * 0.14, -0.56, 0.090)
    ]);
    addMesh(parentB, makePart(new THREE.TubeGeometry(slitEdge, 14, 0.010, 6, false), 'cloth_trim', 'dress_trim', `frost_dress_slit_trim_${suf}`));
  });

  // C) Side & Rear Layered Royal-Blue Panels (frames legs from behind so high-slit negative space pops!)
  addMesh(bSkirtSideL, makePart(createCurvedClothStrip(v => THREE.MathUtils.lerp(0.18, 0.24, v), v => 0.02 + v * 0.10, () => 0, 0.64, 10, 5, 0.012), 'cloth_deep', 'high_slit_dress', 'frost_dress_side_L'));
  addMesh(bSkirtSideR, makePart(createCurvedClothStrip(v => THREE.MathUtils.lerp(0.18, 0.24, v), v => 0.02 + v * 0.10, () => 0, 0.64, 10, 5, 0.012), 'cloth_deep', 'high_slit_dress', 'frost_dress_side_R'));
  addMesh(bSkirtBack,  makePart(createCurvedClothStrip(v => THREE.MathUtils.lerp(0.28, 0.42, v), v => 0.03 + v * 0.12, () => 0, 0.74, 12, 6, 0.016), 'cloth_deep', 'high_slit_dress', 'frost_dress_rear_panel'));

  // 11. SCULPTED TRANSLUCENT CRYSTALLINE ICE ANGEL WINGS (Replaces Rear Cape — Wide, Tall, Feathered & Articulated!)
  // Helper builds a crisp faceted diamond-ice feather blade with tapered tip (origin at quill root, extends along -Y)
  const createIceFeatherGeo = (len, width, thick = 0.014) => {
    const pts = [
      [0, 0],
      [width * 0.44, -len * 0.16],
      [width * 0.52, -len * 0.48],
      [width * 0.30, -len * 0.80],
      [0, -len],
      [-width * 0.30, -len * 0.80],
      [-width * 0.52, -len * 0.48],
      [-width * 0.44, -len * 0.16]
    ];
    return createExtrudedPlate(pts, thick, 0.004);
  };

  const buildIceAngelWingSide = (rootBone, outerBone, sgn, suf) => {
    // A) Radiant sculpted leading-edge wing arch curving UP & OUT from behind shoulder blade
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(sgn * 0.18, 0.14, -0.04),
      new THREE.Vector3(sgn * 0.36, 0.24, -0.07),
      new THREE.Vector3(sgn * 0.48, 0.25, -0.09)
    ]);
    addMesh(rootBone, makePart(new THREE.TubeGeometry(archCurve, 12, 0.022, 6, false), 'cloth_trim', 'ice_cape', `frost_angel_wing_arch_${suf}`));

    // Outer wingtip extension arch (on outerBone so wingtips flutter & flare dramatically!)
    const outerArch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(sgn * 0.18, 0.12, -0.04),
      new THREE.Vector3(sgn * 0.38, 0.16, -0.08),
      new THREE.Vector3(sgn * 0.52, 0.06, -0.11)
    ]);
    addMesh(outerBone, makePart(new THREE.TubeGeometry(outerArch, 10, 0.017, 6, false), 'cloth_trim', 'ice_cape', `frost_angel_wing_tiparch_${suf}`));

    // B) Inner Wing Translucent Crystal Core Web + Tiered Secondary & Covert Feathers
    const innerWeb = makePart(
      createExtrudedPlate([
        [0, 0.02],
        [sgn * 0.18, 0.15],
        [sgn * 0.46, 0.25],
        [sgn * 0.44, -0.26],
        [sgn * 0.24, -0.44],
        [sgn * 0.04, -0.34]
      ], 0.012, 0.003),
      'ice_cape', 'ice_cape', `frost_angel_wing_core_${suf}`
    );
    innerWeb.position.set(0, 0, -0.04);
    addMesh(rootBone, innerWeb);

    // 5 Inner Secondary Ice Pinions (layered downward-sweeping feathered crystal plumes)
    const secSpecs = [
      { x: 0.09, y: 0.05, z: -0.03, len: 0.46, w: 0.095, rz: 0.16, mat: 'ice_cape' },
      { x: 0.17, y: 0.12, z: -0.04, len: 0.56, w: 0.105, rz: 0.26, mat: 'crystal' },
      { x: 0.26, y: 0.18, z: -0.05, len: 0.64, w: 0.110, rz: 0.36, mat: 'ice_cape' },
      { x: 0.35, y: 0.22, z: -0.06, len: 0.70, w: 0.112, rz: 0.46, mat: 'crystal' },
      { x: 0.44, y: 0.24, z: -0.07, len: 0.74, w: 0.110, rz: 0.56, mat: 'ice_cape' }
    ];
    secSpecs.forEach((f, idx) => {
      const m = makePart(createIceFeatherGeo(f.len, f.w, 0.015), f.mat, 'ice_cape', `frost_angel_sec_feather_${suf}_${idx}`);
      m.position.set(sgn * f.x, f.y, f.z);
      m.rotation.set(0.08, -sgn * 0.10, sgn * f.rz);
      addMesh(rootBone, m);
    });

    // 4 Upper Luminous Silver-Ice Covert Crest Feathers framing the upper wing arc
    for (let c = 0; c < 4; c++) {
      const u = (c + 0.4) / 4;
      const cm = makePart(createIceFeatherGeo(0.24 + u * 0.14, 0.082, 0.016), 'cloth_trim', 'ice_cape', `frost_angel_covert_${suf}_${c}`);
      cm.position.set(sgn * (0.10 + u * 0.34), 0.09 + u * 0.16, -0.02 - u * 0.04);
      cm.rotation.set(0.06, -sgn * 0.08, sgn * (0.42 + u * 0.34));
      addMesh(rootBone, cm);
    }

    // C) 6 Tall Sweeping Primary Outer Seraph Flight Pinions (mounted on outerBone for majestic wide flare & flutter!)
    const primSpecs = [
      { x: 0.06, y: 0.05, z: -0.02, len: 0.78, w: 0.112, rz: 0.66, mat: 'crystal' },
      { x: 0.15, y: 0.10, z: -0.04, len: 0.84, w: 0.115, rz: 0.80, mat: 'ice_cape' },
      { x: 0.25, y: 0.13, z: -0.06, len: 0.86, w: 0.112, rz: 0.96, mat: 'cloth_trim' },
      { x: 0.34, y: 0.14, z: -0.08, len: 0.80, w: 0.105, rz: 1.14, mat: 'crystal' },
      { x: 0.43, y: 0.11, z: -0.10, len: 0.68, w: 0.095, rz: 1.32, mat: 'ice_cape' },
      { x: 0.49, y: 0.06, z: -0.11, len: 0.54, w: 0.082, rz: 1.48, mat: 'cloth_trim' }
    ];
    primSpecs.forEach((p, idx) => {
      const pm = makePart(createIceFeatherGeo(p.len, p.w, 0.014), p.mat, 'ice_cape', `frost_angel_prim_feather_${suf}_${idx}`);
      pm.position.set(sgn * p.x, p.y, p.z);
      pm.rotation.set(0.06, -sgn * 0.14, sgn * p.rz);
      addMesh(outerBone, pm);
    });
  };

  buildIceAngelWingSide(bCapeL, bWingOuterL, 1, 'L');
  buildIceAngelWingSide(bCapeR, bCapeOuter, -1, 'R');

  // Subtle crystalline spinal crest brooch anchoring both Ice Angel Wings cleanly at mid-back
  const wingClasp = makePart(createCrystalSpire(0.042, 0.052, 0.16, 6), 'crystal', 'ice_cape', 'frost_angel_wing_clasp');
  wingClasp.position.set(0, 0.02, -0.02);
  addMesh(bCapeC, wingClasp);

  rootGroup.updateMatrixWorld(true);

  return {
    rootGroup,
    bones,
    sockets,
    meshes
  };
}

/**
 * Sample all 18 world-space & projected pixel socket coordinates for any orthographic camera.
 */
export function sampleNeutralSockets(rig, camera, width, height) {
  rig.rootGroup.updateMatrixWorld(true);
  const out = {};
  const v = new THREE.Vector3();
  for (const [name, obj] of Object.entries(rig.sockets)) {
    obj.getWorldPosition(v);
    const world = [Number(v.x.toFixed(4)), Number(v.y.toFixed(4)), Number(v.z.toFixed(4))];
    v.project(camera);
    const px = Number(((v.x * 0.5 + 0.5) * (width - 1)).toFixed(1));
    const py = Number(((0.5 - v.y * 0.5) * (height - 1)).toFixed(1));
    out[name] = { world, pixel: [px, py] };
  }
  return out;
}
