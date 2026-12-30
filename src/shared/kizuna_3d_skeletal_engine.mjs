/**
 * KIZUNA AAA 3D XYZ SKELETAL ENGINE & VOLUMETRIC 128x74 ASCII RASTERIZER
 *
 * Canonical Right-Handed XYZ Model Space (identical to Frost & Moonhowl benchmarks):
 *   +Y = Up (feet planted on ground plane y = 0.0, crown at y ~ 1.85..2.08m)
 *   +Z = Character Forward / Aim Axis (faces viewer in FRONT / SOUTH view, yaw = 0)
 *   +X = Character's LEFT side (viewer's right in FRONT / SOUTH view)
 *   -X = Character's RIGHT side (viewer's left in FRONT / SOUTH view)
 *
 * Compass Yaw Table (rootGroup.rotation.y, camera fixed on +Z looking at origin):
 *   S  (South / Front):      0.0
 *   SE (Southeast / +45°):  +Math.PI * 0.25
 *   E  (East / +90° Right): +Math.PI * 0.50
 *   NE (Northeast / +135°): +Math.PI * 0.75
 *   N  (North / Rear 180°):  Math.PI
 *   NW (Northwest / -135°): -Math.PI * 0.75
 *   W  (West / -90° Left):  -Math.PI * 0.50
 *   SW (Southwest / -45°):  -Math.PI * 0.25
 *
 * Anatomical Right-Handed Joint Laws (enforced by applyAnatomicalPose):
 *   - Downward-hanging limbs (upper_arm, forearm, thigh, calf along -Y):
 *       rotation.x < 0 swings limb FORWARD (+Z)
 *       rotation.x > 0 swings limb BACKWARD (-Z)
 *       Elbow flexion bends FORWARD (+Z) -> forearm.rotation.x <= 0 (NEVER hyperextends backward)
 *       Knee flexion bends BACKWARD (-Z) -> calf.rotation.x >= 0 (NEVER bends forward)
 *   - Upward-pointing spine/chest/head/weapon along +Y:
 *       rotation.x > 0 leans/pitches FORWARD (+Z)
 *       rotation.x < 0 arches/pitches BACKWARD (-Z)
 *   - Torso yaw (rotation.y):
 *       rotation.y > 0 drives RIGHT shoulder (-X) FORWARD (+Z) and LEFT shoulder (+X) BACK (-Z)
 *       rotation.y < 0 drives LEFT shoulder (+X) FORWARD (+Z) and RIGHT shoulder (-X) BACK (-Z)
 */
import * as THREE from 'three';
import { BAKE_PITCH_DEG, FLOOR_SQUASH, HEIGHT_SCALE } from './projection_38deg.mjs';
import {
  PART_ROLES,
  DEFAULT_PROCEDURAL_GAIT_CONFIG,
  normalizeProceduralGaitConfig,
  solveTwoBoneIK,
  createProceduralRigState,
  stepProceduralCreatureGait,
  applyProceduralGaitToThreeRig,
} from './procedural_locomotion.mjs';

export {
  BAKE_PITCH_DEG,
  FLOOR_SQUASH,
  HEIGHT_SCALE,
  PART_ROLES,
  DEFAULT_PROCEDURAL_GAIT_CONFIG,
  normalizeProceduralGaitConfig,
  solveTwoBoneIK,
  createProceduralRigState,
  stepProceduralCreatureGait,
  applyProceduralGaitToThreeRig,
};

export const COLS = 128;
export const ROWS = 74;
export const REF_W = 512;
export const REF_H = 444;

export const DIRS_8_SPEC = [
  { code: 'S',  key: 'FRONT',      yaw: 0.0 },
  { code: 'SE', key: 'SOUTHEAST',  yaw: Math.PI * 0.25 },
  { code: 'E',  key: 'LEFT_SIDE',  yaw: Math.PI * 0.50 },
  { code: 'NE', key: 'NORTHEAST',  yaw: Math.PI * 0.75 },
  { code: 'N',  key: 'REAR',       yaw: Math.PI },
  { code: 'NW', key: 'NORTHWEST',  yaw: -Math.PI * 0.75 },
  { code: 'W',  key: 'RIGHT_SIDE', yaw: -Math.PI * 0.50 },
  { code: 'SW', key: 'SOUTHWEST',  yaw: -Math.PI * 0.25 }
];

export const MATERIAL_BANKS = {
  skin:     [':', ';', '+', 'o', '%', '@'],
  cloth:    [':', ';', '+', '*', '#', '%'],
  armor:    [':', '/', '=', '+', '#', '@'],
  gold:     ['+', '*', '=', '#', '%', '@'],
  hair:     [';', '/', '\\', '~', '#', '%'],
  metal:    ['/', '\\', '=', '+', '#', '@'],
  glow:     ['+', '*', '%', '#', '@', '@'],
  chitin:   [':', ';', '=', '#', '%', '@'],
  wing:     ['.', '`', ':', '/', '\\', '~'],
  dark:     ['.', ':', ';', '%', '#', '@'],
  flame:    ['.', "'", '^', '~', 's', 'S']
};

export function hexToRgb(hex) {
  const n = parseInt(String(hex || '#94a3b8').replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixRgb(a, b, t) {
  const ct = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * ct),
    Math.round(a[1] + (b[1] - a[1]) * ct),
    Math.round(a[2] + (b[2] - a[2]) * ct)
  ];
}

// Quantized 12-step RGB hex keeps rich painterly warm highlights & gold filigree gradients crisp while staying compact
export function rgbToHexQ(r, g, b) {
  const q = (v) => Math.max(0, Math.min(255, Math.round(v / 12) * 12)).toString(16).padStart(2, '0');
  return `#${q(r)}${q(g)}${q(b)}`;
}

export function packAscii128(gStr, cArr, cols = COLS, rows = ROWS) {
  const p = [];
  const pMap = new Map();
  const ci = [];
  let occupied = 0;
  for (let i = 0; i < gStr.length; i++) {
    if (gStr[i] === ' ') continue;
    occupied++;
    const hex = (cArr[i] || '#94a3b8').toLowerCase();
    let pi = pMap.get(hex);
    if (pi === undefined) {
      pi = p.length;
      pMap.set(hex, pi);
      p.push(hex);
    }
    ci.push(pi);
  }
  return { cols, rows, g: gStr, p, ci, occupied };
}

export function createCameraForRig(spec = {}) {
  const halfH = spec.halfHeight ?? 1.24;
  // Match 128x74 visual display aspect (cellW=2.6, cellH=4.05 -> 332.8 / 299.7 = 1.1104)
  const aspect = spec.aspect ?? ((128 * 2.6) / (74 * 4.05));
  const halfW = halfH * aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 30);
  const el = THREE.MathUtils.degToRad(spec.elevationDeg ?? BAKE_PITCH_DEG);
  const d = 8.0;
  const [tx, ty, tz] = spec.target ?? [0.0, 1.02, 0.0];
  cam.position.set(tx, ty + Math.sin(el) * d, tz + Math.cos(el) * d);
  cam.lookAt(tx, ty, tz);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

const _fitCorner = new THREE.Vector3();
const _fitBox = new THREE.Box3();
const _fitMeshBox = new THREE.Box3();
const _fitGroundVec = new THREE.Vector3();

/**
 * 2-pass auto-fitter at BAKE_PITCH_DEG = 38°:
 * Sweeps neutral + optional attack pose callbacks across all 8 azimuths,
 * measuring world mesh vertices/bounds projected into camera space so every
 * frame of every clip stays strictly within |ndc| <= maxNdc (default 0.90)
 * with zero clipping and zero inter-frame scale jitter.
 */
export function autoFitOrtho38Camera(rig, poseCallbacks = [], baseCamSpec = {}, opts = {}) {
  const aspect = opts.aspect ?? baseCamSpec.aspect ?? ((COLS * 2.6) / (ROWS * 4.05));
  const maxNdc = opts.maxNdc ?? 0.90;
  const outCols = opts.cols ?? COLS;
  const outRows = opts.rows ?? ROWS;
  const refW = outCols * 4;
  const refH = outRows * 6;
  const baseHalfH = baseCamSpec.halfHeight ?? 1.24;
  const sinEl = FLOOR_SQUASH;
  const cosEl = HEIGHT_SCALE;

  let minCamY = Infinity;
  let maxCamY = -Infinity;
  let maxAbsCamX = 0;

  const measureCurrentPose = () => {
    rig.rootGroup.updateMatrixWorld(true);
    _fitBox.makeEmpty();
    rig.rootGroup.traverse((child) => {
      if (!child.isMesh || !child.visible || !child.geometry) return;
      if (child.userData?.excludeFromFit) return;
      if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
      if (!child.geometry.boundingBox) return;
      _fitMeshBox.copy(child.geometry.boundingBox);
      if (!isFinite(_fitMeshBox.min.x) || !isFinite(_fitMeshBox.max.x)) return;
      // Measure 8 corners of mesh local AABB transformed into world space
      const mn = _fitMeshBox.min;
      const mx = _fitMeshBox.max;
      const xs = [mn.x, mx.x];
      const ys = [mn.y, mx.y];
      const zs = [mn.z, mx.z];
      for (let ix = 0; ix < 2; ix++) {
        for (let iy = 0; iy < 2; iy++) {
          for (let iz = 0; iz < 2; iz++) {
            _fitCorner.set(xs[ix], ys[iy], zs[iz]).applyMatrix4(child.matrixWorld);
            const camX = _fitCorner.x;
            const camY = _fitCorner.y * cosEl - _fitCorner.z * sinEl;
            if (Math.abs(camX) > maxAbsCamX) maxAbsCamX = Math.abs(camX);
            if (camY < minCamY) minCamY = camY;
            if (camY > maxCamY) maxCamY = camY;
          }
        }
      }
    });
  };

  const savedYaw = rig.rootGroup.rotation.y;
  const azimuths = opts.azimuths ?? DIRS_8_SPEC.map((d) => d.yaw);

  // Neutral sweep across 8 azimuths
  resetRigPose(rig);
  for (const yaw of azimuths) {
    rig.rootGroup.rotation.y = yaw;
    measureCurrentPose();
  }
  // Attack / pose callback sweeps
  for (const cb of poseCallbacks) {
    for (const yaw of azimuths) {
      resetRigPose(rig);
      cb(rig);
      rig.rootGroup.rotation.y = yaw;
      measureCurrentPose();
    }
  }
  resetRigPose(rig);
  rig.rootGroup.rotation.y = savedYaw;
  rig.rootGroup.updateMatrixWorld(true);

  if (!isFinite(minCamY) || !isFinite(maxCamY)) {
    minCamY = -0.2;
    maxCamY = 1.8;
    maxAbsCamX = 0.8;
  }

  // Camera target lies at (0, targetY, 0); its camY is targetY * cosEl
  const midCamY = (minCamY + maxCamY) * 0.5;
  const targetY = Number((midCamY / cosEl).toFixed(4));
  const spanY = Math.max(0.5, maxCamY - minCamY);
  const halfH = Number(Math.max(
    baseHalfH,
    spanY / (2 * maxNdc),
    maxAbsCamX / (maxNdc * aspect)
  ).toFixed(4));

  const camSpec = {
    target: [0.0, targetY, 0.0],
    halfHeight: halfH,
    aspect,
    elevationDeg: BAKE_PITCH_DEG,
  };
  const camera = createCameraForRig(camSpec);

  // Compute ground anchor pixel & centerOffsetY in ref pixel space
  _fitGroundVec.set(0, 0, 0).project(camera);
  const gaPx = Math.round((_fitGroundVec.x * 0.5 + 0.5) * refW);
  const gaPy = Math.round((-_fitGroundVec.y * 0.5 + 0.5) * refH);
  _fitGroundVec.set(0, targetY, 0).project(camera);
  const centerPy = Math.round((-_fitGroundVec.y * 0.5 + 0.5) * refH);

  // Display pixels per 3D meter (using KIZUNA canonical ASCII cell pitch when 128x74)
  const pxPerMeter = Number(((refH / 2) / halfH).toFixed(4));
  return {
    camera,
    camSpec,
    bakePitchDeg: BAKE_PITCH_DEG,
    halfHeight: halfH,
    targetY,
    pxPerMeter,
    groundAnchorPx: [gaPx, gaPy],
    centerOffsetY: centerPy - gaPy,
    maxAbsCamX: Number(maxAbsCamX.toFixed(4)),
    minCamY: Number(minCamY.toFixed(4)),
    maxCamY: Number(maxCamY.toFixed(4)),
  };
}

/* ============================================================================
 * 1. SCULPTED 3D GEOMETRY PRIMITIVES (True Volumetric XYZ Forms)
 * ============================================================================ */

export function makePartMesh(geometry, matSpec, partObjId, opts = {}) {
  const spec = matSpec && typeof matSpec === 'object' ? matSpec : {};
  const safeHex = spec.baseHex ?? spec.color ?? '#94a3b8';
  const safeHexStr = typeof safeHex === 'number'
    ? `#${safeHex.toString(16).padStart(6, '0')}`
    : String(safeHex);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color: safeHex,
      side: THREE.DoubleSide,
      transparent: false,
      opacity: 1.0,
      depthWrite: true,
      depthTest: true,
    })
  );
  mesh.name = opts.name || partObjId;
  mesh.userData = {
    partObjId,
    partLayer: opts.partLayer || 'BODY',
    bank: spec.bank || 'cloth',
    baseRgb: hexToRgb(spec.baseHex || safeHexStr),
    shadowRgb: hexToRgb(spec.shadowHex || spec.baseHex || safeHexStr),
    hiRgb: hexToRgb(spec.hiHex || spec.baseHex || safeHexStr),
    accentRgb: spec.accentHex ? hexToRgb(spec.accentHex) : null,
    detailPattern: opts.detailPattern || spec.detailPattern || null,
    emissive: !!spec.emissive,
    forceGlyph: opts.forceGlyph || null
  };
  return mesh;
}

/**
 * Downward-hanging sculpted limb (t=0 at top pivot y=0, t=1 at bottom y=-length).
 * Elliptical cross-section (scaleX, scaleZ) gives real anatomical muscle & side-profile depth!
 */
export function createTaperedLimbGeo(profile, length, radialSegs = 10, scaleX = 1.0, scaleZ = 1.0) {
  const pts = [new THREE.Vector2(0.002, -length)];
  for (let i = profile.length - 1; i >= 0; i--) {
    pts.push(new THREE.Vector2(Math.max(0.002, profile[i][1]), -profile[i][0] * length));
  }
  pts.push(new THREE.Vector2(0.002, 0));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.scale(scaleX, 1.0, scaleZ);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Upward-growing sculpted volume (t=0 at bottom y=0, t=1 at top y=+height).
 * Used for torsos, waists, necks, hats, crowns, collars.
 */
export function createUpwardLatheGeo(profile, height, radialSegs = 12, scaleX = 1.0, scaleZ = 1.0) {
  const pts = [new THREE.Vector2(0.002, 0)];
  for (let i = 0; i < profile.length; i++) {
    pts.push(new THREE.Vector2(Math.max(0.002, profile[i][1]), profile[i][0] * height));
  }
  pts.push(new THREE.Vector2(0.002, height));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.scale(scaleX, 1.0, scaleZ);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved 3D cloth/coat/skirt/hair panel with real backward (-Z) sweep & flare
 * so side profiles (E/W) show dramatic silhouette flow!
 */
export function createCurvedPanelGeo(widthFn, curveZFn, curveXFn, height, segsY = 7, segsX = 4, archDepth = 0.04) {
  const geo = new THREE.BufferGeometry();
  const pos = [];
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
      const arch = Math.cos((u - 0.5) * Math.PI) * archDepth;
      pos.push(cx + lx, y, cz + arch);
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
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Extruded beveled 3D polygon (for greatswords, katanas, sea anchors, cards, wings, crowns).
 */
export function createExtrudedGeo(points2D, depth = 0.03, bevel = 0.008) {
  const shape = new THREE.Shape();
  shape.moveTo(points2D[0][0], points2D[0][1]);
  for (let i = 1; i < points2D.length; i++) shape.lineTo(points2D[i][0], points2D[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 4
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Adds a sculpted 3D anatomical head (cranium, jaw/chin, projecting nose bridge,
 * brow ridge, and glowing twin eyes) so BOTH front and 90° side views read immediately as a face!
 */
export function buildSculptedHeadParts(headBone, skinMat, eyeMat, partPrefix, scale = 1.0) {
  // Cranium + jaw (slightly elongated front-to-back along Z for true 3D profile!)
  const skullGeo = new THREE.SphereGeometry(0.145 * scale, 10, 8);
  skullGeo.scale(0.92, 1.12, 1.06);
  const skull = makePartMesh(skullGeo, skinMat, `${partPrefix}_FACE_CORE`, { partLayer: 'BODY' });
  skull.position.set(0, 0.14 * scale, 0.01 * scale);
  headBone.add(skull);

  // Sculpted chin / jaw projecting slightly forward (+Z)
  const jawGeo = new THREE.ConeGeometry(0.088 * scale, 0.13 * scale, 8);
  jawGeo.rotateX(Math.PI);
  jawGeo.scale(0.92, 1.0, 1.05);
  const jaw = makePartMesh(jawGeo, skinMat, `${partPrefix}_JAW`, { partLayer: 'BODY' });
  jaw.position.set(0, 0.035 * scale, 0.048 * scale);
  headBone.add(jaw);

  // Projecting 3D nose bridge (+Z) — crucial for unmistakable 90° side profile!
  const noseGeo = new THREE.ConeGeometry(0.026 * scale, 0.068 * scale, 5);
  noseGeo.rotateX(Math.PI * 0.5);
  const nose = makePartMesh(noseGeo, skinMat, `${partPrefix}_FACE_CORE`, { partLayer: 'BODY' });
  nose.position.set(0, 0.125 * scale, 0.155 * scale);
  headBone.add(nose);

  // Twin glowing eyes set on +Z face plane
  const eyeGeo = new THREE.SphereGeometry(0.026 * scale, 6, 5);
  eyeGeo.scale(1.25, 0.72, 0.65);
  for (const sgn of [-1, 1]) {
    const eye = makePartMesh(eyeGeo.clone(), eyeMat, `${partPrefix}_EYES`, {
      partLayer: 'BODY',
      forceGlyph: '@'
    });
    eye.position.set(sgn * 0.052 * scale, 0.155 * scale, 0.132 * scale);
    headBone.add(eye);
  }
}

/* ============================================================================
 * 2. CANONICAL HUMANOID 3D SKELETON BUILDER & ANATOMICAL POSE DRIVER
 * ============================================================================ */

export function createHumanoidSkeleton(cfg = {}) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'root';

  const pelvisY = cfg.pelvisY ?? 0.96;
  const spineH = cfg.spineH ?? 0.24;
  const chestH = cfg.chestH ?? 0.28;
  const neckY = cfg.neckY ?? 0.30;
  const shoulderX = cfg.shoulderX ?? 0.24;
  const shoulderY = cfg.shoulderY ?? 0.24;
  const upperArmL = cfg.upperArmL ?? 0.32;
  const forearmL = cfg.forearmL ?? 0.30;
  const hipX = cfg.hipX ?? 0.12;
  const thighL = cfg.thighL ?? 0.44;
  const calfL = cfg.calfL ?? 0.44;

  const bones = {};
  const addBone = (name, parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    parent.add(g);
    bones[name] = g;
    return g;
  };

  const pelvis = addBone('pelvis', rootGroup, 0, pelvisY, 0);
  const spine = addBone('spine', pelvis, 0, spineH, 0);
  const chest = addBone('chest', spine, 0, chestH, 0);
  const neck = addBone('neck', chest, 0, neckY, 0.01);
  const head = addBone('head', neck, 0, 0.08, 0.01);

  // Right arm (-X in model space, viewer's left in Front/South view)
  const clavicle_R = addBone('clavicle_R', chest, -shoulderX * 0.45, shoulderY, 0);
  const upper_arm_R = addBone('upper_arm_R', clavicle_R, -shoulderX * 0.55, -0.02, 0.02);
  const forearm_R = addBone('forearm_R', upper_arm_R, 0, -upperArmL, 0);
  const hand_R = addBone('hand_R', forearm_R, 0, -forearmL, 0);
  const weapon_R = addBone('weapon_R', hand_R, 0, -0.04, 0.03);

  // Left arm (+X in model space, viewer's right in Front/South view)
  const clavicle_L = addBone('clavicle_L', chest, shoulderX * 0.45, shoulderY, 0);
  const upper_arm_L = addBone('upper_arm_L', clavicle_L, shoulderX * 0.55, -0.02, 0.02);
  const forearm_L = addBone('forearm_L', upper_arm_L, 0, -upperArmL, 0);
  const hand_L = addBone('hand_L', forearm_L, 0, -forearmL, 0);
  const weapon_L = addBone('weapon_L', hand_L, 0, -0.04, 0.03);

  // Legs (Right at -X, Left at +X)
  const thigh_R = addBone('thigh_R', pelvis, -hipX, -0.04, 0);
  const calf_R = addBone('calf_R', thigh_R, 0, -thighL, 0);
  const foot_R = addBone('foot_R', calf_R, 0, -calfL, 0);

  const thigh_L = addBone('thigh_L', pelvis, hipX, -0.04, 0);
  const calf_L = addBone('calf_L', thigh_L, 0, -thighL, 0);
  const foot_L = addBone('foot_L', calf_L, 0, -calfL, 0);

  // Secondary articulated chains (back prop/cape, hair chain, skirt/coat tails)
  const back_prop = addBone('back_prop', chest, 0, shoulderY * 0.72, -0.14);
  const hair_root = addBone('hair_root', head, 0, 0.16, -0.10);
  const hair_mid = addBone('hair_mid', hair_root, 0, -0.18, -0.12);
  const hair_tip = addBone('hair_tip', hair_mid, 0, -0.20, -0.12);
  const skirt_back = addBone('skirt_back', pelvis, 0, -0.04, -0.12);
  const skirt_R = addBone('skirt_R', pelvis, -hipX * 1.15, -0.02, 0.0);
  const skirt_L = addBone('skirt_L', pelvis, hipX * 1.15, -0.02, 0.0);
  const skirt_front = addBone('skirt_front', pelvis, 0, -0.03, 0.11);

  const sockets = {};
  const addSocket = (name, parentBone, lx = 0, ly = 0, lz = 0) => {
    const s = new THREE.Object3D();
    s.name = `socket_${name}`;
    s.position.set(lx, ly, lz);
    parentBone.add(s);
    sockets[name] = s;
    return s;
  };

  addSocket('GROUND_ANCHOR', rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', chest, 0, 0.14, 0.14);

  return { rootGroup, bones, sockets, addBone, addSocket, rest: null };
}

export function captureRestPose(rig) {
  const rest = {};
  for (const [k, b] of Object.entries(rig.bones)) {
    rest[k] = { pos: b.position.clone(), rot: b.rotation.clone(), scale: b.scale.clone(), visible: b.visible };
  }
  rig.rest = rest;
}

export function resetRigPose(rig) {
  if (!rig.rest) return;
  for (const [k, b] of Object.entries(rig.bones)) {
    const r = rig.rest[k];
    if (!r) continue;
    b.position.copy(r.pos);
    b.rotation.copy(r.rot);
    b.scale.copy(r.scale);
    b.visible = r.visible !== undefined ? r.visible : true;
  }
  rig.rootGroup.rotation.set(0, 0, 0);
  rig.rootGroup.position.set(0, 0, 0);
}

/**
 * Applies anatomically-signed 3D XYZ pose deltas relative to rest pose.
 * Guarantees true 3D human/insectoid biomechanics in ALL 8 compass directions:
 *   - lungeZ > 0 moves pelvis FORWARD (+Z)
 *   - spinePitch > 0 leans upper body FORWARD (+Z)
 *   - spineYaw > 0 drives RIGHT shoulder (-X) FORWARD (+Z)
 *   - armRFwd / armLFwd > 0 swings arm FORWARD & UP (+Z)
 *   - armROut / armLOut > 0 abducts arm OUTWARD away from body
 *   - elbowRBend / elbowLBend >= 0 flexes elbow FORWARD (+Z) (clamped >= 0)
 *   - thighRFwd / thighLFwd > 0 swings thigh FORWARD (+Z)
 *   - kneeRBend / kneeLBend >= 0 flexes knee BACKWARD (-Z) (clamped >= 0)
 */
export function applyAnatomicalPose(rig, p = {}) {
  resetRigPose(rig);
  const b = rig.bones;
  const r = rig.rest;

  if (b.pelvis) {
    b.pelvis.position.x = r.pelvis.pos.x + (p.shiftX || 0);
    b.pelvis.position.y = r.pelvis.pos.y + (p.liftY || 0);
    b.pelvis.position.z = r.pelvis.pos.z + (p.lungeZ || 0);
    b.pelvis.rotation.x = r.pelvis.rot.x + (p.pelvisPitch || 0);
    b.pelvis.rotation.y = r.pelvis.rot.y + (p.pelvisYaw || 0);
    b.pelvis.rotation.z = r.pelvis.rot.z + (p.pelvisRoll || 0);
  }
  if (b.spine) {
    b.spine.rotation.x = r.spine.rot.x + (p.spinePitch || 0) * 0.55;
    b.spine.rotation.y = r.spine.rot.y + (p.spineYaw || 0) * 0.50;
    b.spine.rotation.z = r.spine.rot.z + (p.spineRoll || 0) * 0.50;
  }
  if (b.chest) {
    b.chest.rotation.x = r.chest.rot.x + (p.spinePitch || 0) * 0.45;
    b.chest.rotation.y = r.chest.rot.y + (p.spineYaw || 0) * 0.50;
    b.chest.rotation.z = r.chest.rot.z + (p.spineRoll || 0) * 0.50;
  }
  if (b.head) {
    // Head counter-rotates automatically to keep gaze locked on target (+Z) unless overridden
    const autoHeadYaw = -(p.pelvisYaw || 0) * 0.45 - (p.spineYaw || 0) * 0.55;
    b.head.rotation.y = r.head.rot.y + (p.headYaw ?? autoHeadYaw);
    b.head.rotation.x = r.head.rot.x + (p.headPitch || 0);
    b.head.rotation.z = r.head.rot.z + (p.headRoll || 0);
  }

  // Right Arm (-X): armRFwd > 0 -> rx < 0 (forward +Z), armROut > 0 -> rz < 0 (outward -X)
  if (b.upper_arm_R) {
    b.upper_arm_R.rotation.x = r.upper_arm_R.rot.x - (p.armRFwd || 0);
    b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z - (p.armROut || 0);
    b.upper_arm_R.rotation.y = r.upper_arm_R.rot.y + (p.armRTwist || 0);
  }
  if (b.forearm_R) {
    const bendR = Math.max(-0.08, p.elbowRBend || 0);
    b.forearm_R.rotation.x = r.forearm_R.rot.x - bendR;
    b.forearm_R.rotation.z = r.forearm_R.rot.z + (p.forearmRRoll || 0);
  }
  if (b.weapon_R) {
    b.weapon_R.rotation.x = r.weapon_R.rot.x + (p.weaponRPitch || 0);
    b.weapon_R.rotation.y = r.weapon_R.rot.y + (p.weaponRYaw || 0);
    b.weapon_R.rotation.z = r.weapon_R.rot.z + (p.weaponRRoll || 0);
  }

  // Left Arm (+X): armLFwd > 0 -> rx < 0 (forward +Z), armLOut > 0 -> rz > 0 (outward +X)
  if (b.upper_arm_L) {
    b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x - (p.armLFwd || 0);
    b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z + (p.armLOut || 0);
    b.upper_arm_L.rotation.y = r.upper_arm_L.rot.y + (p.armLTwist || 0);
  }
  if (b.forearm_L) {
    const bendL = Math.max(-0.08, p.elbowLBend || 0);
    b.forearm_L.rotation.x = r.forearm_L.rot.x - bendL;
    b.forearm_L.rotation.z = r.forearm_L.rot.z + (p.forearmLRoll || 0);
  }
  if (b.weapon_L) {
    b.weapon_L.rotation.x = r.weapon_L.rot.x + (p.weaponLPitch || 0);
    b.weapon_L.rotation.y = r.weapon_L.rot.y + (p.weaponLYaw || 0);
    b.weapon_L.rotation.z = r.weapon_L.rot.z + (p.weaponLRoll || 0);
  }

  // Legs: thighFwd > 0 -> rx < 0 (forward +Z), kneeBend >= 0 -> rx > 0 (bends backward -Z)
  if (b.thigh_R) {
    b.thigh_R.rotation.x = r.thigh_R.rot.x - (p.thighRFwd || 0);
    b.thigh_R.rotation.z = r.thigh_R.rot.z - (p.thighROut || 0);
  }
  if (b.calf_R) {
    b.calf_R.rotation.x = r.calf_R.rot.x + Math.max(0, p.kneeRBend || 0);
  }
  if (b.thigh_L) {
    b.thigh_L.rotation.x = r.thigh_L.rot.x - (p.thighLFwd || 0);
    b.thigh_L.rotation.z = r.thigh_L.rot.z + (p.thighLOut || 0);
  }
  if (b.calf_L) {
    b.calf_L.rotation.x = r.calf_L.rot.x + Math.max(0, p.kneeLBend || 0);
  }

  // Secondary follow-through chains (hair, cloak, skirt/coattails)
  const lag = (p.lungeZ || 0) * 1.4 + (p.cloakFlow || 0);
  if (b.back_prop) {
    b.back_prop.rotation.x = r.back_prop.rot.x + Math.max(-0.25, lag * 0.45);
  }
  if (b.hair_root) {
    const hFlow = (p.hairFlow || 0) + lag * 0.4;
    b.hair_root.rotation.x = r.hair_root.rot.x + hFlow * 0.45;
    b.hair_root.rotation.y = r.hair_root.rot.y - (p.spineYaw || 0) * 0.25;
  }
  if (b.hair_mid) b.hair_mid.rotation.x = r.hair_mid.rot.x + ((p.hairFlow || 0) + lag * 0.5) * 0.35;
  if (b.hair_tip) b.hair_tip.rotation.x = r.hair_tip.rot.x + ((p.hairFlow || 0) + lag * 0.6) * 0.35;
  if (b.skirt_back) b.skirt_back.rotation.x = r.skirt_back.rot.x + Math.max(-0.2, lag * 0.55);
  if (b.skirt_R) b.skirt_R.rotation.z = r.skirt_R.rot.z - Math.abs(lag) * 0.22 - (p.skirtFlare || 0);
  if (b.skirt_L) b.skirt_L.rotation.z = r.skirt_L.rot.z + Math.abs(lag) * 0.22 + (p.skirtFlare || 0);

  // Optional insectoid/special bones (Queen Vespa wings & abdomen/stinger)
  const wFlap = p.wingFlap || 0;
  const wLift = p.wingLift || 0;
  const wPitch = p.wingPitch || 0;
  if (b.wing_UR) {
    b.wing_UR.rotation.x = r.wing_UR.rot.x + wPitch;
    b.wing_UR.rotation.y = r.wing_UR.rot.y + wFlap;
    b.wing_UR.rotation.z = r.wing_UR.rot.z - wLift;
  }
  if (b.wing_UL) {
    b.wing_UL.rotation.x = r.wing_UL.rot.x + wPitch;
    b.wing_UL.rotation.y = r.wing_UL.rot.y - wFlap;
    b.wing_UL.rotation.z = r.wing_UL.rot.z + wLift;
  }
  if (b.wing_LR) {
    b.wing_LR.rotation.x = r.wing_LR.rot.x + wPitch * 0.85;
    b.wing_LR.rotation.y = r.wing_LR.rot.y + wFlap * 0.85;
    b.wing_LR.rotation.z = r.wing_LR.rot.z - wLift * 0.72;
  }
  if (b.wing_LL) {
    b.wing_LL.rotation.x = r.wing_LL.rot.x + wPitch * 0.85;
    b.wing_LL.rotation.y = r.wing_LL.rot.y - wFlap * 0.85;
    b.wing_LL.rotation.z = r.wing_LL.rot.z + wLift * 0.72;
  }
  if (b.abdomen) {
    b.abdomen.rotation.x = r.abdomen.rot.x + (p.abdomenCurl || 0);
  }
  if (b.stinger) {
    b.stinger.position.z = r.stinger.pos.z + (p.stingerThrust || 0);
    b.stinger.rotation.x = r.stinger.rot.x + (p.stingerPitch || 0);
  }
}

/* ============================================================================
 * 2B. CANONICAL CELESTIAL ORB ENTITY 3D SKELETON & ORBITAL POSE DRIVER
 * Dedicated non-humanoid rig for Pip, Pop, and future floating orb bosses/mobs.
 * Zero pelvis/thigh/calf/shoulder humanoid hacks: pure hovering faceted core,
 * counter-rotating gyroscopic armillary rings, satellite mini-orbs, and chain.
 * ============================================================================ */

export function createOrbEntitySkeleton(cfg = {}) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'root';

  const hoverY = cfg.hoverY ?? 1.16;
  const coreRadius = cfg.coreRadius ?? 0.40;
  const innerRingR = cfg.innerRingR ?? 0.62;
  const outerRingR = cfg.outerRingR ?? 0.78;
  const satOrbitR = cfg.satOrbitR ?? 0.92;
  const satCount = Math.max(2, Math.min(6, cfg.satCount ?? 4));

  const bones = {};
  const addBone = (name, parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    parent.add(g);
    bones[name] = g;
    return g;
  };

  const hover_pivot = addBone('hover_pivot', rootGroup, 0, hoverY, 0);
  const core = addBone('core', hover_pivot, 0, 0, 0);
  const crown_apex = addBone('crown_apex', core, 0, coreRadius + 0.04, 0);
  const gyro_tilt = addBone('gyro_tilt', hover_pivot, 0, 0, 0);
  const inner_ring = addBone('inner_ring', gyro_tilt, 0, 0, 0);
  const outer_ring = addBone('outer_ring', gyro_tilt, 0, 0, 0);
  const equator_ring = addBone('equator_ring', gyro_tilt, 0, 0, 0);
  const sat_orbit = addBone('sat_orbit', hover_pivot, 0, 0, 0);

  for (let i = 0; i < satCount; i++) {
    const a = (i / satCount) * Math.PI * 2;
    addBone(`sat_${i}`, sat_orbit, Math.cos(a) * satOrbitR, Math.sin(a * 2) * 0.14, Math.sin(a) * satOrbitR);
  }

  const chain_shackle = addBone('chain_shackle', hover_pivot, 0, -(coreRadius + 0.12), -0.04);

  const sockets = {};
  const addSocket = (name, parentBone, lx = 0, ly = 0, lz = 0) => {
    const s = new THREE.Object3D();
    s.name = `socket_${name}`;
    s.position.set(lx, ly, lz);
    parentBone.add(s);
    sockets[name] = s;
    return s;
  };

  // Orb-native sockets + canonical KIZUNA pipeline compatibility aliases
  addSocket('GROUND_ANCHOR', rootGroup, 0, 0, 0);
  addSocket('CORE_PULSE', core, 0, 0, coreRadius * 0.55);
  addSocket('CHEST_CORE', core, 0, 0, coreRadius * 0.45);
  addSocket('CROWN_APEX', crown_apex, 0, 0.24, 0);
  addSocket('ORBIT_RING_R', inner_ring, -innerRingR, 0, 0);
  addSocket('ORBIT_RING_L', inner_ring, innerRingR, 0, 0);
  addSocket('WEAPON_TIP_R', inner_ring, -innerRingR, 0, 0.06);
  addSocket('HAND_CAST_L', inner_ring, innerRingR, 0, 0.06);
  addSocket('BACK_WING_R', outer_ring, -outerRingR, 0.10, -0.06);
  addSocket('BACK_WING_L', outer_ring, outerRingR, 0.10, -0.06);
  addSocket('CHAIN_LINK', chain_shackle, 0, -0.18, 0);

  return {
    rootGroup,
    bones,
    sockets,
    addBone,
    addSocket,
    rest: null,
    rigArchetype: 'ORB_ENTITY',
    rigKind: 'orb_entity',
    isOrbEntity: true,
    orbSpec: { hoverY, coreRadius, innerRingR, outerRingR, satOrbitR, satCount }
  };
}

export function applyOrbPose(rig, p = {}) {
  resetRigPose(rig);
  const b = rig.bones;
  const r = rig.rest;
  if (!b || !r) return;

  if (b.hover_pivot) {
    b.hover_pivot.position.x = r.hover_pivot.pos.x + (p.shiftX || 0);
    b.hover_pivot.position.y = r.hover_pivot.pos.y + (p.liftY || 0);
    b.hover_pivot.position.z = r.hover_pivot.pos.z + (p.lungeZ || 0);
    b.hover_pivot.rotation.x = r.hover_pivot.rot.x + (p.pitch || 0);
    b.hover_pivot.rotation.y = r.hover_pivot.rot.y + (p.yaw || 0);
    b.hover_pivot.rotation.z = r.hover_pivot.rot.z + (p.roll || 0);
  }
  if (b.core) {
    b.core.rotation.x = r.core.rot.x + (p.coreSpinX || 0);
    b.core.rotation.y = r.core.rot.y + (p.coreSpinY || 0);
    b.core.rotation.z = r.core.rot.z + (p.coreSpinZ || 0);
    const sc = Math.max(0.35, 1.0 + (p.corePulse || 0));
    b.core.scale.set(sc, sc, sc);
  }
  if (b.crown_apex) {
    b.crown_apex.position.y = r.crown_apex.pos.y + (p.crownLift || 0);
    b.crown_apex.rotation.y = r.crown_apex.rot.y + (p.crownSpin || 0);
  }
  if (b.gyro_tilt) {
    b.gyro_tilt.rotation.x = r.gyro_tilt.rot.x + (p.gyroPitch || 0);
    b.gyro_tilt.rotation.y = r.gyro_tilt.rot.y + (p.gyroYaw || 0);
    b.gyro_tilt.rotation.z = r.gyro_tilt.rot.z + (p.gyroRoll || 0);
  }
  if (b.inner_ring) {
    b.inner_ring.rotation.x = r.inner_ring.rot.x + (p.innerSpinX || 0);
    b.inner_ring.rotation.y = r.inner_ring.rot.y + (p.innerSpinY || 0);
    b.inner_ring.rotation.z = r.inner_ring.rot.z + (p.innerSpinZ || 0);
    const isc = Math.max(0.35, 1.0 + (p.innerScale || 0));
    b.inner_ring.scale.set(isc, isc, isc);
  }
  if (b.outer_ring) {
    b.outer_ring.rotation.x = r.outer_ring.rot.x + (p.outerSpinX || 0);
    b.outer_ring.rotation.y = r.outer_ring.rot.y + (p.outerSpinY || 0);
    b.outer_ring.rotation.z = r.outer_ring.rot.z + (p.outerSpinZ || 0);
    const osc = Math.max(0.35, 1.0 + (p.outerScale || 0));
    b.outer_ring.scale.set(osc, osc, osc);
  }
  if (b.equator_ring) {
    b.equator_ring.rotation.x = r.equator_ring.rot.x + (p.equatorSpinX || 0);
    b.equator_ring.rotation.y = r.equator_ring.rot.y + (p.equatorSpinY || 0);
    b.equator_ring.rotation.z = r.equator_ring.rot.z + (p.equatorSpinZ || 0);
    const esc = Math.max(0.35, 1.0 + (p.equatorScale || 0));
    b.equator_ring.scale.set(esc, esc, esc);
  }
  if (b.sat_orbit) {
    b.sat_orbit.rotation.x = r.sat_orbit.rot.x + (p.satOrbitPitch || 0);
    b.sat_orbit.rotation.y = r.sat_orbit.rot.y + (p.satOrbitYaw || 0);
    b.sat_orbit.rotation.z = r.sat_orbit.rot.z + (p.satOrbitRoll || 0);
  }
  const satSpread = Math.max(0.40, 1.0 + (p.satSpread || 0));
  const satBob = p.satBob || 0;
  for (let i = 0; i < 6; i++) {
    const sb = b[`sat_${i}`];
    const sr = r[`sat_${i}`];
    if (!sb || !sr) continue;
    sb.position.x = sr.pos.x * satSpread;
    sb.position.z = sr.pos.z * satSpread;
    sb.position.y = sr.pos.y + Math.sin((p.satOrbitYaw || 0) * 2 + i * 1.57) * satBob;
    sb.rotation.y = sr.rot.y + (p.satOrbitYaw || 0) * 1.5;
  }
  if (b.chain_shackle) {
    b.chain_shackle.rotation.x = r.chain_shackle.rot.x + (p.chainPitch || 0);
    b.chain_shackle.rotation.y = r.chain_shackle.rot.y + (p.chainYaw || 0);
    b.chain_shackle.rotation.z = r.chain_shackle.rot.z + (p.chainRoll || 0);
  }
}

export function assertRigFinite(rig, label = 'pose') {
  for (const [k, b] of Object.entries(rig?.bones || {})) {
    const vals = [
      b.position.x, b.position.y, b.position.z,
      b.rotation.x, b.rotation.y, b.rotation.z,
      b.scale.x, b.scale.y, b.scale.z
    ];
    for (const v of vals) {
      if (!Number.isFinite(v)) {
        throw new Error(`[RIG_NAN_GUARD] Non-finite transform on bone "${k}" during ${label}`);
      }
    }
    if (b.scale.x <= 0.01 || b.scale.y <= 0.01 || b.scale.z <= 0.01) {
      throw new Error(`[RIG_SCALE_GUARD] Collapsed bone "${k}" scale during ${label}`);
    }
  }
}

export function listPartObjectsManifest(rootObj) {
  const map = new Map();
  rootObj.traverse((o) => {
    if (!o.isMesh || !o.userData?.partObjId) return;
    const id = o.userData.partObjId;
    const triCount = o.geometry?.index ? o.geometry.index.count / 3 : (o.geometry?.attributes?.position?.count || 0) / 3;
    const cur = map.get(id) || { object_id: id, parent_layer: o.userData.partLayer || 'BODY', mesh_count: 0, tri_count: 0 };
    cur.mesh_count++;
    cur.tri_count += Math.round(triCount);
    map.set(id, cur);
  });
  return Array.from(map.values());
}

/* ============================================================================
 * 3. HIGH-FIDELITY 3D -> 128x74 VOLUMETRIC ASCII MULTIPASS RASTERIZER
 * ============================================================================ */

let _bufW = 0;
let _bufH = 0;
let _zbuf = new Float32Array(0);
let _alpha = new Uint8Array(0);
let _colR = new Uint8Array(0);
let _colG = new Uint8Array(0);
let _colB = new Uint8Array(0);
let _nxBuf = new Float32Array(0);
let _nyBuf = new Float32Array(0);
let _bankIdx = new Uint8Array(0);
let _forceCh = new Uint8Array(0);

let _cellCap = 0;
let _cellHits = new Uint8Array(0);
let _cellR = new Float32Array(0);
let _cellG = new Float32Array(0);
let _cellB = new Float32Array(0);
let _cellNx = new Float32Array(0);
let _cellNy = new Float32Array(0);
let _cellZ = new Float32Array(0);
let _cellBank = new Uint8Array(0);
let _cellForced = new Uint16Array(0);

function ensureRasterBuffers(rw, rh) {
  if (rw === _bufW && rh === _bufH) return;
  _bufW = rw;
  _bufH = rh;
  const rn = rw * rh;
  _zbuf = new Float32Array(rn);
  _alpha = new Uint8Array(rn);
  _colR = new Uint8Array(rn);
  _colG = new Uint8Array(rn);
  _colB = new Uint8Array(rn);
  _nxBuf = new Float32Array(rn);
  _nyBuf = new Float32Array(rn);
  _bankIdx = new Uint8Array(rn);
  _forceCh = new Uint8Array(rn);
}

function ensureCellBuffers(cellCount) {
  if (cellCount <= _cellCap) return;
  _cellCap = cellCount;
  _cellHits = new Uint8Array(cellCount);
  _cellR = new Float32Array(cellCount);
  _cellG = new Float32Array(cellCount);
  _cellB = new Float32Array(cellCount);
  _cellNx = new Float32Array(cellCount);
  _cellNy = new Float32Array(cellCount);
  _cellZ = new Float32Array(cellCount);
  _cellBank = new Uint8Array(cellCount);
  _cellForced = new Uint16Array(cellCount);
}

const BANK_LIST = Object.keys(MATERIAL_BANKS);
const BANK_INDEX = Object.fromEntries(BANK_LIST.map((k, i) => [k, i]));

const _v0 = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _n = new THREE.Vector3();
const _vp = new THREE.Matrix4();
const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _keyDir = new THREE.Vector3();
const _sockVec = new THREE.Vector3();

/**
 * Rasterizes a posed Three.js 3D rig into a crisp volumetric ASCII frame (default 128x74,
 * or expanded action-box cols x rows) with directional silhouette bevels & 3-point lighting.
 */
export function rasterizeRigToAscii128(rootObj, camera, opts = {}) {
  const outCols = opts.cols || COLS;
  const outRows = opts.rows || ROWS;
  const RW = outCols * 3;
  const RH = outRows * 4;
  ensureRasterBuffers(RW, RH);

  rootObj.updateMatrixWorld(true);
  _zbuf.fill(Infinity);
  _alpha.fill(0);
  _forceCh.fill(0);

  _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const m = _vp.elements;
  camera.getWorldDirection(_camFwd);
  _camRight.crossVectors(_camFwd, _worldUp).normalize();
  _camUp.crossVectors(_camRight, _camFwd).normalize();
  _keyDir
    .set(0, 0, 0)
    .addScaledVector(_camFwd, -0.60)
    .addScaledVector(_camUp, 0.66)
    .addScaledVector(_camRight, 0.44)
    .normalize();

  const halfW = (RW - 1) * 0.5;
  const halfH = (RH - 1) * 0.5;
  const allowedLayers = opts.allowedLayers || null;
  const crimsonTint = opts.crimsonTint || 0;
  const goldTint = opts.goldTint || 0;
  const fireBounce = opts.fireBounce || 0;
  const flamePhase = opts.flamePhase || 0;

  rootObj.traverse((obj) => {
    if (!obj.isMesh || !obj.visible || !obj.geometry) return;
    let cur = obj;
    while (cur) {
      if (!cur.visible) return;
      cur = cur.parent;
    }
    const ud = obj.userData || {};
    if (allowedLayers && !allowedLayers.has(ud.partLayer || 'BODY')) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;

    const baseRgb = ud.baseRgb || [180, 180, 195];
    const shadowRgb = ud.shadowRgb || [70, 75, 95];
    const hiRgb = ud.hiRgb || [245, 245, 255];
    const accentRgb = ud.accentRgb || hiRgb;
    const detailPattern = ud.detailPattern || null;
    const emissive = !!ud.emissive;
    const bIdx = BANK_INDEX[ud.bank] ?? 1;
    const fChCode = ud.forceGlyph ? ud.forceGlyph.charCodeAt(0) : 0;

    const index = obj.geometry.index;
    const triCount = index ? index.count / 3 : pos.count / 3;
    const mw = obj.matrixWorld;

    for (let t = 0; t < triCount; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

      // Local-space centroid (bone-locked so filigree, hair strands & pleats NEVER swim when rotating 360°!)
      const lx = (pos.getX(i0) + pos.getX(i1) + pos.getX(i2)) / 3;
      const ly = (pos.getY(i0) + pos.getY(i1) + pos.getY(i2)) / 3;
      const lz = (pos.getZ(i0) + pos.getZ(i1) + pos.getZ(i2)) / 3;

      _v0.fromBufferAttribute(pos, i0).applyMatrix4(mw);
      _v1.fromBufferAttribute(pos, i1).applyMatrix4(mw);
      _v2.fromBufferAttribute(pos, i2).applyMatrix4(mw);

      const sx0 = (m[0] * _v0.x + m[4] * _v0.y + m[8] * _v0.z + m[12]) * halfW + halfW;
      const sy0 = halfH - (m[1] * _v0.x + m[5] * _v0.y + m[9] * _v0.z + m[13]) * halfH;
      const sz0 = m[2] * _v0.x + m[6] * _v0.y + m[10] * _v0.z + m[14];

      const sx1 = (m[0] * _v1.x + m[4] * _v1.y + m[8] * _v1.z + m[12]) * halfW + halfW;
      const sy1 = halfH - (m[1] * _v1.x + m[5] * _v1.y + m[9] * _v1.z + m[13]) * halfH;
      const sz1 = m[2] * _v1.x + m[6] * _v1.y + m[10] * _v1.z + m[14];

      const sx2 = (m[0] * _v2.x + m[4] * _v2.y + m[8] * _v2.z + m[12]) * halfW + halfW;
      const sy2 = halfH - (m[1] * _v2.x + m[5] * _v2.y + m[9] * _v2.z + m[13]) * halfH;
      const sz2 = m[2] * _v2.x + m[6] * _v2.y + m[10] * _v2.z + m[14];

      const area = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
      if (Math.abs(area) < 0.04) continue;

      const xMin = Math.max(0, Math.floor(Math.min(sx0, sx1, sx2)));
      const xMax = Math.min(RW - 1, Math.ceil(Math.max(sx0, sx1, sx2)));
      const yMin = Math.max(0, Math.floor(Math.min(sy0, sy1, sy2)));
      const yMax = Math.min(RH - 1, Math.ceil(Math.max(sy0, sy1, sy2)));
      if (xMin > xMax || yMin > yMax) continue;

      _e1.subVectors(_v1, _v0);
      _e2.subVectors(_v2, _v0);
      _n.crossVectors(_e1, _e2);
      const nLen = _n.length();
      if (nLen < 1e-8) continue;
      _n.divideScalar(nLen);
      if (_n.dot(_camFwd) > 0) _n.negate();

      const cnx = _n.dot(_camRight);
      const cny = _n.dot(_camUp);
      const cnz = -_n.dot(_camFwd);
      const ndl = _n.dot(_keyDir);
      const hemi = _n.y * 0.5 + 0.5;
      const rim = Math.pow(Math.max(0, 1 - Math.abs(cnz)), 1.75) * (0.28 + fireBounce * 0.34);
      let shade = emissive ? 0.94 : (ndl * 0.58 + hemi * 0.34 + rim + 0.06);

      let col = shade >= 0.44
        ? mixRgb(baseRgb, hiRgb, Math.min(1, (shade - 0.44) / 0.56))
        : mixRgb(shadowRgb, baseRgb, Math.max(0, (shade + 0.22) / 0.66));

      // Perceptual warm-key / cool-shadow color temperature modeling (Weber-Fechner depth separation)
      if (!emissive) {
        if (ndl > 0.35) {
          col = mixRgb(col, [255, 240, 210], Math.min(0.14, (ndl - 0.35) * 0.22));
        } else if (ndl < -0.10) {
          col = mixRgb(col, [26, 40, 68], Math.min(0.18, (-0.10 - ndl) * 0.24));
        }
      }

      // Bone-locked 3D painterly concept-art detail patterns (filigree gold stitching, hair waves, dress pleats, blade runes)
      if (detailPattern === 'filigree') {
        const wave = Math.sin(lx * 38 + ly * 26) * Math.cos(lz * 34 - ly * 22);
        const seam = Math.abs(Math.sin(ly * 28));
        if (wave > 0.42 || seam > 0.92) col = mixRgb(col, accentRgb, 0.78);
        else if (wave < -0.52) col = mixRgb(col, shadowRgb, 0.45);
      } else if (detailPattern === 'hair_waves') {
        const strand = Math.sin(lx * 44 + lz * 36 + Math.sin(ly * 14) * 2.2);
        const halo = Math.max(0, 1 - Math.abs(cnz)) * 0.65;
        if (strand > 0.55 || halo > 0.42) col = mixRgb(col, accentRgb, Math.min(0.88, 0.52 + halo * 0.45));
        else if (strand < -0.58) col = mixRgb(col, shadowRgb, 0.48);
      } else if (detailPattern === 'pleats') {
        const pleat = Math.sin((Math.atan2(lx, lz + 0.001) * 10) + lx * 28);
        const hemGlow = ly < -0.52 ? 0.78 : (ly < -0.44 ? 0.38 : 0);
        if (hemGlow > 0) col = mixRgb(col, accentRgb, hemGlow);
        else if (pleat > 0.58) col = mixRgb(col, accentRgb, 0.55);
        else if (pleat < -0.55) col = mixRgb(col, shadowRgb, 0.45);
      } else if (detailPattern === 'blade_runes') {
        const rune = Math.sin(ly * 42) * Math.cos(lx * 60);
        if (Math.abs(lx) < 0.032 || rune > 0.52) col = mixRgb(col, accentRgb, 0.85);
      } else if (detailPattern === 'wing_flame') {
        // High-contrast blazing fire wings: luminous white-gold heart -> vivid amber-orange -> bright crimson edge
        const turb = Math.sin(lx * 24 + Math.sin(ly * 14 - flamePhase * 1.6) * 2.2 + lz * 16) * 0.48
                   + Math.cos(ly * 18 - flamePhase * 2.0 + lx * 12) * 0.46;
        const edgeFade = Math.max(0, 1 - Math.abs(cnz));
        const heat = Math.max(0.24, Math.min(1, 0.66 + turb * 0.36 - edgeFade * 0.20));
        if (heat > 0.72) {
          col = mixRgb([255, 214, 72], [255, 252, 208], (heat - 0.72) / 0.28);
        } else if (heat > 0.44) {
          col = mixRgb([255, 118, 32], [255, 212, 70], (heat - 0.44) / 0.28);
        } else {
          col = mixRgb([228, 42, 22], [255, 116, 32], (heat - 0.24) / 0.20);
        }
      } else if (detailPattern === 'living_flame') {
        // Real organic upward-rising flame turbulence: white-gold core -> bright orange body -> crimson wispy tips!
        const turb = Math.sin(lx * 26 + Math.sin(ly * 15 - flamePhase * 1.6) * 2.4 + lz * 18) * 0.52
                   + Math.cos(ly * 20 - flamePhase * 2.1 + lx * 14) * 0.48;
        const edgeFade = Math.max(0, 1 - Math.abs(cnz));
        const heat = Math.max(0, Math.min(1, 0.52 + turb * 0.44 - edgeFade * 0.34));
        if (heat > 0.72) {
          col = mixRgb([255, 198, 52], [255, 250, 196], (heat - 0.72) / 0.28);
        } else if (heat > 0.40) {
          col = mixRgb([255, 92, 24], [255, 196, 48], (heat - 0.40) / 0.32);
        } else {
          col = mixRgb([196, 26, 20], [255, 88, 24], heat / 0.40);
        }
      } else if (detailPattern === 'skirt_flames') {
        // Wavy upward-licking golden-orange flame motif woven directly into the lower princess skirt!
        const pleat = Math.sin((Math.atan2(lx, lz + 0.001) * 10) + lx * 26);
        const tongueWave = -0.58 + Math.sin(lx * 32 + lz * 24 + flamePhase * 0.9) * 0.16
                         + Math.cos(lx * 58 - flamePhase * 1.2) * 0.08;
        if (ly < tongueWave - 0.14) {
          // Blazing gold-white lower fire hem
          const core = Math.sin(lx * 44 + ly * 26 - flamePhase * 1.4);
          col = core > 0.2 ? [255, 244, 168] : [255, 174, 38];
        } else if (ly < tongueWave) {
          // Licking orange-gold flame tongues rising up the crimson skirt
          col = mixRgb([255, 118, 28], [255, 224, 96], Math.max(0, Math.min(1, (tongueWave - ly) / 0.14)));
        } else if (pleat > 0.58) {
          col = mixRgb(col, accentRgb, 0.48);
        } else if (pleat < -0.55) {
          col = mixRgb(col, shadowRgb, 0.45);
        }
      } else if (detailPattern === 'dragon_scales' || detailPattern === 'scales') {
        // Staggered imbricated dragon scales: deep beveled cups with burnished accent scale ridges
        const row = ly * 24.0;
        const rowInt = Math.floor(row);
        const colCoord = (lx * 22.0 + lz * 14.0) + ((rowInt & 1) * 0.5);
        const uRow = row - rowInt;
        const uCol = colCoord - Math.floor(colCoord);
        const rimDist = Math.hypot((uCol - 0.5) * 1.15, (uRow - 0.35) * 1.25);
        if (rimDist > 0.64) {
          col = mixRgb(col, shadowRgb, 0.72);
        } else if (rimDist > 0.52) {
          col = mixRgb(col, accentRgb, 0.62);
        } else if (rimDist < 0.25) {
          col = mixRgb(col, hiRgb, 0.42);
        }
      } else if (detailPattern === 'feathers') {
        // Imbricated avian/angelic plumes: central bright rachis spine + angled vane barbs + shadowed overlap tips
        const row = ly * 18.0;
        const rowInt = Math.floor(row);
        const colCoord = (lx * 18.0 + lz * 14.0) + ((rowInt & 1) * 0.5);
        const uRow = row - rowInt;
        const uCol = colCoord - Math.floor(colCoord);
        const dx = Math.abs(uCol - 0.5);
        const barb = Math.sin((dx * 16.0 + uRow * 7.5) * Math.PI);
        if (dx < 0.085) {
          col = mixRgb(col, hiRgb, 0.65);
        } else if (uRow < 0.16) {
          col = mixRgb(col, shadowRgb, 0.68);
        } else if (uRow > 0.84) {
          col = mixRgb(col, accentRgb, 0.62);
        } else if (barb > 0.45) {
          col = mixRgb(col, accentRgb, 0.32);
        } else if (barb < -0.55) {
          col = mixRgb(col, shadowRgb, 0.35);
        }
      } else if (detailPattern === 'plate_ribs' || detailPattern === 'armor_plates') {
        // Chamfered overlapping plate lames with dark joint grooves, sunlit bevels, and edge rivets
        const seam = ly * 16.0;
        const f = seam - Math.floor(seam);
        const rivetWave = Math.cos(lx * 38.0 + lz * 32.0);
        if (f < 0.14) {
          col = mixRgb(col, shadowRgb, 0.78);
        } else if (f < 0.28) {
          col = mixRgb(col, hiRgb, 0.56);
        } else if (f > 0.78 && rivetWave > 0.72) {
          col = mixRgb(col, accentRgb, 0.82);
        } else if (Math.abs(lx) < 0.036) {
          col = mixRgb(col, accentRgb, 0.48);
        }
      } else if (detailPattern === 'chitin_ribs') {
        // Segmented insectoid/arthropod carapace bands with glossy dorsal crest
        const ring = Math.sin(ly * 32.0 + Math.abs(lx) * 8.0);
        const dorsal = Math.max(0, 1 - Math.abs(lx) * 5.0);
        if (ring < -0.62) {
          col = mixRgb(col, shadowRgb, 0.72);
        } else if (ring > 0.55 || dorsal > 0.65) {
          col = mixRgb(col, accentRgb, 0.58);
        }
      } else if (detailPattern === 'fur_tufts') {
        // Shaggy layered pelt locks with jagged dark undercoat & tipped highlights
        const tuft = Math.sin(lx * 34.0 + lz * 28.0 + Math.sin(ly * 22.0) * 1.8)
                   * Math.cos(ly * 26.0 - Math.abs(lx) * 12.0);
        const tipGlow = Math.max(0, 1 - Math.abs(cnz)) * 0.45;
        if (tuft < -0.35) {
          col = mixRgb(col, shadowRgb, 0.68);
        } else if (tuft > 0.42 || tipGlow > 0.30) {
          col = mixRgb(col, accentRgb, 0.54);
        }
      }

      if (fireBounce > 0 && !emissive) {
        // Saturated molten-gold firelight grazing the silhouette edges & under-planes (1:1 Lina PYRE concept look!)
        const underBounce = Math.max(0, -_n.y) * 0.42 + rim * 0.72;
        if (underBounce > 0.16) {
          col = mixRgb(col, [255, 164, 40], Math.min(0.58, underBounce * fireBounce));
        }
      }

      if (crimsonTint > 0) {
        const lum = (0.2126 * col[0] + 0.7152 * col[1] + 0.0722 * col[2]) / 255;
        const tCol = lum > 0.65 ? [255, 195, 200] : (lum > 0.35 ? [238, 42, 62] : [138, 16, 32]);
        col = mixRgb(col, tCol, crimsonTint);
      }
      if (goldTint > 0) {
        const lum = (0.2126 * col[0] + 0.7152 * col[1] + 0.0722 * col[2]) / 255;
        const tCol = lum > 0.65 ? [255, 245, 180] : [245, 168, 36];
        col = mixRgb(col, tCol, goldTint);
      }

      const invArea = 1 / area;
      for (let py = yMin; py <= yMax; py++) {
        const fy = py + 0.5;
        const rowOff = py * RW;
        for (let px = xMin; px <= xMax; px++) {
          const fx = px + 0.5;
          const w0 = ((sx1 - fx) * (sy2 - fy) - (sy1 - fy) * (sx2 - fx)) * invArea;
          if (w0 < -1e-4) continue;
          const w1 = ((sx2 - fx) * (sy0 - fy) - (sy2 - fy) * (sx0 - fx)) * invArea;
          if (w1 < -1e-4) continue;
          const w2 = 1 - w0 - w1;
          if (w2 < -1e-4) continue;
          const z = w0 * sz0 + w1 * sz1 + w2 * sz2;
          const pIdx = rowOff + px;
          if (z < _zbuf[pIdx]) {
            _zbuf[pIdx] = z;
            _alpha[pIdx] = 255;
            _colR[pIdx] = col[0];
            _colG[pIdx] = col[1];
            _colB[pIdx] = col[2];
            _nxBuf[pIdx] = cnx;
            _nyBuf[pIdx] = cny;
            _bankIdx[pIdx] = bIdx;
            _forceCh[pIdx] = fChCode;
          }
        }
      }
    }
  });

  const cellCount = outCols * outRows;
  ensureCellBuffers(cellCount);
  const glyphs = new Array(cellCount).fill(' ');
  const colors = new Array(cellCount).fill('');
  let minRow = outRows - 1, maxRow = 0, minCol = outCols - 1, maxCol = 0;

  // Pass 1: Downsample 3x4 supersampled subpixels into cell buffers (zero-GC)
  for (let r = 0; r < outRows; r++) {
    const py0 = r * 4;
    for (let c = 0; c < outCols; c++) {
      const px0 = c * 3;
      let hits = 0, sumR = 0, sumG = 0, sumB = 0, sumNx = 0, sumNy = 0;
      let frontZ = Infinity, domBank = 1, forced = 0;
      for (let dy = 0; dy < 4; dy++) {
        const rowOff = (py0 + dy) * RW;
        for (let dx = 0; dx < 3; dx++) {
          const pi = rowOff + px0 + dx;
          if (_alpha[pi]) {
            hits++;
            sumR += _colR[pi];
            sumG += _colG[pi];
            sumB += _colB[pi];
            sumNx += _nxBuf[pi];
            sumNy += _nyBuf[pi];
            if (_zbuf[pi] < frontZ) {
              frontZ = _zbuf[pi];
              domBank = _bankIdx[pi];
              if (_forceCh[pi]) forced = _forceCh[pi];
            }
          }
        }
      }
      const idx = r * outCols + c;
      _cellHits[idx] = hits;
      _cellZ[idx] = frontZ;
      if (hits >= 3) {
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
        _cellR[idx] = sumR / hits;
        _cellG[idx] = sumG / hits;
        _cellB[idx] = sumB / hits;
        _cellNx[idx] = sumNx / hits;
        _cellNy[idx] = sumNy / hits;
        _cellBank[idx] = domBank;
        _cellForced[idx] = forced;
      }
    }
  }

  // Pass 2: Human-eye Mach-band depth-crevice occlusion, foreground lip lift & normal-break bevel separation
  const camDepthSpan = Math.max(1, (camera.far || 50) - (camera.near || 0.1));
  const depthCreviceThresh = (2.0 * 0.14) / camDepthSpan;

  for (let r = 0; r < outRows; r++) {
    for (let c = 0; c < outCols; c++) {
      const idx = r * outCols + c;
      const hits = _cellHits[idx];
      if (hits < 3) continue;

      let avgR = _cellR[idx];
      let avgG = _cellG[idx];
      let avgB = _cellB[idx];
      const avgNx = _cellNx[idx];
      const avgNy = _cellNy[idx];
      const frontZ = _cellZ[idx];
      const bankName = BANK_LIST[_cellBank[idx]];
      const forced = _cellForced[idx];

      let isCreviceRecessed = false;
      let isForegroundLip = false;
      let isNormalCrease = false;
      let creaseNx = avgNx;
      let creaseNy = avgNy;

      if (bankName !== 'flame') {
        const avgNz = Math.sqrt(Math.max(0.01, 1 - Math.min(0.99, avgNx * avgNx + avgNy * avgNy)));
        let minNeighborZ = frontZ;
        let maxNeighborZ = frontZ;
        let minDot = 1.0;

        if (c > 0 && _cellHits[idx - 1] >= 3) {
          const ni = idx - 1;
          const nz = _cellZ[ni];
          if (nz < minNeighborZ) minNeighborZ = nz;
          if (nz > maxNeighborZ) maxNeighborZ = nz;
          if (Math.abs(nz - frontZ) <= depthCreviceThresh) {
            const n2z = Math.sqrt(Math.max(0.01, 1 - Math.min(0.99, _cellNx[ni] * _cellNx[ni] + _cellNy[ni] * _cellNy[ni])));
            const d = avgNx * _cellNx[ni] + avgNy * _cellNy[ni] + avgNz * n2z;
            if (d < minDot) { minDot = d; creaseNx = _cellNx[ni] - avgNx; creaseNy = _cellNy[ni] - avgNy; }
          }
        }
        if (c + 1 < outCols && _cellHits[idx + 1] >= 3) {
          const ni = idx + 1;
          const nz = _cellZ[ni];
          if (nz < minNeighborZ) minNeighborZ = nz;
          if (nz > maxNeighborZ) maxNeighborZ = nz;
          if (Math.abs(nz - frontZ) <= depthCreviceThresh) {
            const n2z = Math.sqrt(Math.max(0.01, 1 - Math.min(0.99, _cellNx[ni] * _cellNx[ni] + _cellNy[ni] * _cellNy[ni])));
            const d = avgNx * _cellNx[ni] + avgNy * _cellNy[ni] + avgNz * n2z;
            if (d < minDot) { minDot = d; creaseNx = _cellNx[ni] - avgNx; creaseNy = _cellNy[ni] - avgNy; }
          }
        }
        if (r > 0 && _cellHits[idx - outCols] >= 3) {
          const ni = idx - outCols;
          const nz = _cellZ[ni];
          if (nz < minNeighborZ) minNeighborZ = nz;
          if (nz > maxNeighborZ) maxNeighborZ = nz;
          if (Math.abs(nz - frontZ) <= depthCreviceThresh) {
            const n2z = Math.sqrt(Math.max(0.01, 1 - Math.min(0.99, _cellNx[ni] * _cellNx[ni] + _cellNy[ni] * _cellNy[ni])));
            const d = avgNx * _cellNx[ni] + avgNy * _cellNy[ni] + avgNz * n2z;
            if (d < minDot) { minDot = d; creaseNx = _cellNx[ni] - avgNx; creaseNy = _cellNy[ni] - avgNy; }
          }
        }
        if (r + 1 < outRows && _cellHits[idx + outCols] >= 3) {
          const ni = idx + outCols;
          const nz = _cellZ[ni];
          if (nz < minNeighborZ) minNeighborZ = nz;
          if (nz > maxNeighborZ) maxNeighborZ = nz;
          if (Math.abs(nz - frontZ) <= depthCreviceThresh) {
            const n2z = Math.sqrt(Math.max(0.01, 1 - Math.min(0.99, _cellNx[ni] * _cellNx[ni] + _cellNy[ni] * _cellNy[ni])));
            const d = avgNx * _cellNx[ni] + avgNy * _cellNy[ni] + avgNz * n2z;
            if (d < minDot) { minDot = d; creaseNx = _cellNx[ni] - avgNx; creaseNy = _cellNy[ni] - avgNy; }
          }
        }

        if (minNeighborZ < frontZ - depthCreviceThresh) {
          isCreviceRecessed = true;
          avgR = avgR * 0.64 + 6;
          avgG = avgG * 0.64 + 8;
          avgB = avgB * 0.68 + 14;
        } else if (maxNeighborZ > frontZ + depthCreviceThresh) {
          isForegroundLip = true;
          avgR = Math.min(255, avgR * 1.10 + 6);
          avgG = Math.min(255, avgG * 1.09 + 5);
          avgB = Math.min(255, avgB * 1.06 + 3);
        } else if (minDot < 0.48) {
          isNormalCrease = true;
          avgR *= 0.82;
          avgG *= 0.82;
          avgB = Math.min(255, avgB * 0.86 + 6);
        }
      }

      const lum = (0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB) / 255;

      let ch;
      if (forced) {
        ch = String.fromCharCode(forced);
      } else if (bankName === 'flame') {
        // Organic flickering ASCII fire glyphs: wispy rising embers/tips at edges, curling S/~ flame tongues inside (NEVER stiff metal bevels!)
        const waveHash = Math.sin(r * 0.85 + c * 0.45 - flamePhase * 1.8) + Math.cos(c * 1.15 - r * 0.55 + flamePhase * 1.3);
        if (hits <= 4) {
          if (waveHash < -0.92) continue;
          const edgeChars = ['^', "'", '~', '*', 's', '`'];
          ch = edgeChars[Math.abs(Math.floor((r * 7 + c * 13 + flamePhase * 5))) % edgeChars.length];
        } else if (hits <= 9) {
          const curlChars = ['~', 's', 'S', '(', ')', '^', '*'];
          ch = curlChars[Math.abs(Math.floor((r * 5 + c * 11 + flamePhase * 4 + waveHash * 3))) % curlChars.length];
        } else {
          const coreChars = lum > 0.74 ? ['S', '*', '~', 's'] : (lum > 0.48 ? ['s', '~', 'S', '^'] : ['~', '^', 's', '*']);
          ch = coreChars[Math.abs(Math.floor((r * 3 + c * 7 + flamePhase * 3 + waveHash * 2))) % coreChars.length];
        }
      } else if (hits <= 8 || isNormalCrease) {
        // Crisp directional silhouette edge or interior normal-break bevel stroke
        const dirNx = isNormalCrease ? creaseNx : avgNx;
        const dirNy = isNormalCrease ? creaseNy : avgNy;
        const ang = Math.atan2(dirNy, dirNx);
        const absA = Math.abs(ang);
        if (absA > 2.6 || absA < 0.55) ch = '|';
        else if (absA > 1.15 && absA < 1.95) ch = '-';
        else ch = (dirNx * dirNy > 0) ? '/' : '\\';
      } else {
        const slope = Math.hypot(avgNx, avgNy);
        const bank = MATERIAL_BANKS[bankName] || MATERIAL_BANKS.cloth;
        if (slope > 0.62 && lum > 0.25 && lum < 0.85 && !isCreviceRecessed) {
          // Sculptural 3D contour strokes along curved ridges, armor bevels & hair waves
          const ang = Math.atan2(avgNy, avgNx);
          const absA = Math.abs(ang);
          if (absA > 2.45 || absA < 0.65) ch = ((r + c) % 3 === 0) ? '#' : '|';
          else if (absA > 1.2 && absA < 1.9) ch = ((r + c) % 2 === 0) ? '=' : '+';
          else ch = (avgNx * avgNy > 0) ? '/' : '\\';
        } else {
          const jitter = ((r * 7 + c * 13) % 3 === 0) ? 0.08 : 0;
          const lumMod = isCreviceRecessed ? Math.max(0, lum - 0.12) : (isForegroundLip ? Math.min(0.99, lum + 0.08) : lum);
          const bi = Math.max(0, Math.min(bank.length - 1, Math.floor((lumMod + jitter) * bank.length)));
          ch = bank[bi];
        }
      }
      glyphs[idx] = ch;
      colors[idx] = rgbToHexQ(avgR, avgG, avgB);
    }
  }

  return {
    packed: packAscii128(glyphs.join(''), colors, outCols, outRows),
    bounds: { minRow, maxRow, minCol, maxCol }
  };
}

const _floorSockVec = new THREE.Vector3();
const _originSockVec = new THREE.Vector3();

/**
 * Projects all named 3D socket Object3Ds to dual 3D + floor-projected coordinates
 * relative to GROUND_ANCHOR (0, 0, 0) through the active 38° orthographic camera.
 * Keeps legacy `pixel` / `cell` keys for full backwards compatibility.
 */
export function sampleRigSockets(rig, camera, opts = {}) {
  const outCols = opts.cols || COLS;
  const outRows = opts.rows || ROWS;
  const refW = outCols * 4;
  const refH = outRows * 6;
  rig.rootGroup.updateMatrixWorld(true);

  _originSockVec.set(0, 0, 0).project(camera);
  const gaPx = Math.round((_originSockVec.x * 0.5 + 0.5) * refW);
  const gaPy = Math.round((-_originSockVec.y * 0.5 + 0.5) * refH);

  const out = {};
  const socketEntries = rig.sockets ? Object.entries(rig.sockets) : [];
  for (const [name, obj] of socketEntries) {
    if (!obj || typeof obj.getWorldPosition !== 'function') continue;
    obj.getWorldPosition(_sockVec);
    const wx = Number(_sockVec.x.toFixed(4));
    const wy = Number(_sockVec.y.toFixed(4));
    const wz = Number(_sockVec.z.toFixed(4));

    // Elevated weapon/socket tip projection
    _floorSockVec.set(wx, wy, wz).project(camera);
    const px = Math.round((_floorSockVec.x * 0.5 + 0.5) * refW);
    const py = Math.round((-_floorSockVec.y * 0.5 + 0.5) * refH);
    const col = Math.round((px / refW) * outCols);
    const row = Math.round((py / refH) * outRows);

    // Ground-projected drop point directly below [x, 0, z]
    _floorSockVec.set(wx, 0, wz).project(camera);
    const fpx = Math.round((_floorSockVec.x * 0.5 + 0.5) * refW);
    const fpy = Math.round((-_floorSockVec.y * 0.5 + 0.5) * refH);

    out[name] = {
      pixel: [px, py],
      cell: [col, row],
      worldPos: [wx, wy, wz],
      muzzleOffset: [px - gaPx, py - gaPy],
      floorOffset: [fpx - gaPx, fpy - gaPy],
    };
  }

  // Always guarantee GROUND_ANCHOR socket entry
  if (!out.GROUND_ANCHOR) {
    out.GROUND_ANCHOR = {
      pixel: [gaPx, gaPy],
      cell: [Math.round((gaPx / refW) * outCols), Math.round((gaPy / refH) * outRows)],
      worldPos: [0, 0, 0],
      muzzleOffset: [0, 0],
      floorOffset: [0, 0],
    };
  }
  return out;
}
