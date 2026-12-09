/**
 * KIZUNA Authoritative Neutral 3D Quadruped Model — Moonhowl, Astral Carver (Boss #3)
 *
 * Primary Visual Authority: assets/audit_19/moonhowl_concept.png & assets/audit_19/moonhowl_repaired.png
 * Authority Lock:           pipeline/authority/moonhowl.authority.json (STRICT QUADRUPED WOLF BEAST)
 * Primary Instruments:      Hunched Shoulder Mantle & Twin Detachable Crescents (CRESCENT_CREST),
 *                           Slashing Crimson-Glow Forepaw (CRIMSON_PAW),
 *                           Snarling Open Fanged Lupine Maw (MAW_MOUTH)
 *
 * Anatomy & Proportion Architecture (Canine Osteology · Spline-Lofted Organic Meshes):
 *   - Laterally compressed deep thoracic ribcage + dramatic upward abdominal lumbar tuck
 *   - Steep predatory prowl profile: hindquarters low -> towering sloped shoulder crest peak ->
 *     neck lunging forward & downward so snarling wolf head sits aggressive & low!
 *   - True 3-segment digitigrade hind legs (forward thigh -> tucked stifle -> backward-protruding hock -> tall metatarsal)
 *   - Athletic forelegs (sloped scapula/humerus -> tucked elbow -> sleek radius -> clawed wrist & talons)
 *   - Zero Zoid pipes, zero fat sphere blocks, zero baked ghost SFX, zero black-pit interiors.
 */

import * as THREE from 'three';

/* ============================================================================
 * 1. AUTHORITATIVE MATERIAL & SEMANTIC REGISTRIES (High-Contrast Dark Wolf + Silver Rim + Crimson Paw)
 * ============================================================================ */

export const MATERIAL_REGISTRY = {
  fur_charcoal:    { id: 1,  baseHex: '#283548', shadowHex: '#131c2b', hiHex: '#94a3b8', idColor: '#283548', roughness: 0.82, metalness: 0.04 },
  fur_slate:       { id: 2,  baseHex: '#3f4f66', shadowHex: '#1e293b', hiHex: '#cbd5e1', idColor: '#3f4f66', roughness: 0.72, metalness: 0.05 },
  fur_silver:      { id: 3,  baseHex: '#8fa3bc', shadowHex: '#475569', hiHex: '#f8fafc', idColor: '#8fa3bc', roughness: 0.62, metalness: 0.10 },
  armour_obsidian: { id: 4,  baseHex: '#334155', shadowHex: '#172033', hiHex: '#cbd5e1', idColor: '#3b82f6', roughness: 0.28, metalness: 0.76 },
  armour_moonsteel:{ id: 5,  baseHex: '#94a3b8', shadowHex: '#334155', hiHex: '#ffffff', idColor: '#93c5fd', roughness: 0.20, metalness: 0.88 },
  crescent_astral: { id: 6,  baseHex: '#e0f2fe', shadowHex: '#7dd3fc', hiHex: '#ffffff', idColor: '#67e8f9', roughness: 0.10, metalness: 0.30 },
  eye_astral:      { id: 7,  baseHex: '#ffffff', shadowHex: '#67e8f9', hiHex: '#ffffff', idColor: '#22d3ee', roughness: 0.05, metalness: 0.15 },
  fang_ivory:      { id: 8,  baseHex: '#ffffff', shadowHex: '#cbd5e1', hiHex: '#ffffff', idColor: '#ffffff', roughness: 0.14, metalness: 0.12 },
  maw_inner:       { id: 9,  baseHex: '#6b0f1a', shadowHex: '#35050a', hiHex: '#be123c', idColor: '#9d174d', roughness: 0.68, metalness: 0.04 },
  paw_crimson_dim: { id: 10, baseHex: '#dc2626', shadowHex: '#7f1d1d', hiHex: '#fca5a5', idColor: '#dc2626', roughness: 0.30, metalness: 0.18 },
  paw_crimson:     { id: 11, baseHex: '#ef4444', shadowHex: '#b91c1c', hiHex: '#ffe4e6', idColor: '#f87171', roughness: 0.14, metalness: 0.26 },
  claw_crimson:    { id: 12, baseHex: '#fecdd3', shadowHex: '#e11d48', hiHex: '#ffffff', idColor: '#fda4af', roughness: 0.10, metalness: 0.46 },
  claw_steel:      { id: 13, baseHex: '#f1f5f9', shadowHex: '#64748b', hiHex: '#ffffff', idColor: '#cbd5e1', roughness: 0.16, metalness: 0.80 }
};

export const SEMANTIC_REGISTRY = {
  torso_spine:       { id: 1,  color: '#3b82f6', label: 'Compressed Lupine Ribcage & Tucked Loin' },
  hindquarters:      { id: 2,  color: '#6366f1', label: 'Sloped Croup & Muscular Hindquarters' },
  neck_mane:         { id: 3,  color: '#60a5fa', label: 'Swept Wolf Neck Ruff & Shoulder Mane' },
  head_muzzle:       { id: 4,  color: '#34d399', label: 'Chiseled Wolf Skull, Tapered Snout & Alert Ears' },
  jaw_fangs:         { id: 5,  color: '#f8fafc', label: 'Snarling Hinged Mandible & Razor Fangs' },
  eye_astral:        { id: 6,  color: '#22d3ee', label: 'Slanted Luminous Astral Wolf Eyes' },
  shoulder_armor:    { id: 7,  color: '#93c5fd', label: 'Flush Swept Moonsteel Shoulder Pauldron & Medallion' },
  crescent_crest:    { id: 8,  color: '#fde047', label: 'Twin Detachable Upper Shoulder Crescents' },
  leg_front_right:   { id: 9,  color: '#f97316', label: 'Right Slashing Forelimb' },
  paw_crimson_right: { id: 10, color: '#ef4444', label: 'Gradient Crimson-Charged Right Forepaw & Talons' },
  leg_front_left:    { id: 11, color: '#38bdf8', label: 'Planted Left Steel-Clawed Forelimb' },
  leg_hind_right:    { id: 12, color: '#a855f7', label: 'Right Digitigrade Hind Leg & Hock' },
  leg_hind_left:     { id: 13, color: '#818cf8', label: 'Left Digitigrade Hind Leg & Hock' },
  tail_bush:         { id: 14, color: '#cbd5e1', label: 'Wind-Swept Plumed Wolf Tail' }
};

/* ============================================================================
 * 2. LOCKED 8-DIRECTION ORTHOGRAPHIC CAMERAS (128x74 Grid @ 512x444 Px)
 * ============================================================================ */

export const CAMERA_CONTRACT = {
  projection: 'ORTHOGRAPHIC',
  elevation_deg: 7,
  ortho_half_height: 1.06,
  target: [-0.08, 0.66, 0.0],
  distance: 8.0,
  floor_plane_y: 0.0,
  render_resolution: { width: 512, height: 444 },
  grid: { cols: 128, rows: 74 },
  directions_8: {
    FRONT:      { azimuth_deg: 0,    compass: 'SOUTH',     label: 'Heroic Front-3/4 Wolf Stance (Facing Camera & Right)' },
    SOUTHEAST:  { azimuth_deg: 36,   compass: 'SOUTHEAST', label: 'Head-On Predator Snarl (+36°)' },
    LEFT_SIDE:  { azimuth_deg: 88,   compass: 'EAST',      label: 'Left Flank Stalk (+88°)' },
    NORTHEAST:  { azimuth_deg: 138,  compass: 'NORTHEAST', label: 'Rear-Left 3/4 (+138°)' },
    REAR:       { azimuth_deg: 180,  compass: 'NORTH',     label: 'Rear Haunches & Tail Plume (180°)' },
    NORTHWEST:  { azimuth_deg: -138, compass: 'NORTHWEST', label: 'Rear-Right 3/4 (-138°)' },
    RIGHT_SIDE: { azimuth_deg: -88,  compass: 'WEST',      label: 'Right Shoulder Armor & Crimson Claw (-88°)' },
    SOUTHWEST:  { azimuth_deg: -36,  compass: 'SOUTHWEST', label: 'Broadside Concept Prowl (-36°)' }
  }
};

export function createOrthographicCameraFromSpec(spec, aspect = 512 / 444) {
  const hh = spec.halfHeight || CAMERA_CONTRACT.ortho_half_height;
  const hw = hh * aspect;
  const cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, 0.1, 30);
  const az = THREE.MathUtils.degToRad(spec.azimuth_deg ?? 0);
  const el = THREE.MathUtils.degToRad(spec.elevation_deg ?? CAMERA_CONTRACT.elevation_deg);
  const dist = CAMERA_CONTRACT.distance;
  const [tx, ty, tz] = spec.target || CAMERA_CONTRACT.target;
  cam.position.set(
    tx + Math.sin(az) * Math.cos(el) * dist,
    ty + Math.sin(el) * dist,
    tz + Math.cos(az) * Math.cos(el) * dist
  );
  cam.lookAt(tx, ty, tz);
  cam.updateMatrixWorld(true);
  return cam;
}

/* ============================================================================
 * 3. SPLINE-LOFTED ORGANIC WOLF MESH BUILDERS
 * ============================================================================ */

function makePart(geometry, materialId, semanticId, name, opts = {}) {
  const mSpec = MATERIAL_REGISTRY[materialId] || MATERIAL_REGISTRY.fur_slate;
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opts.overrideColor || mSpec.baseHex),
    roughness: mSpec.roughness,
    metalness: mSpec.metalness
  });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = name;
  mesh.userData = {
    materialId,
    semanticId,
    partLayer: opts.partLayer || 'BODY_ANATOMY',
    baseColorHex: opts.overrideColor || mSpec.baseHex,
    shadowColorHex: opts.shadowColorHex || mSpec.shadowHex,
    hiColorHex: opts.hiColorHex || mSpec.hiHex
  };
  return mesh;
}

/**
 * Custom Cross-Section Lofted BufferGeometry:
 * Skins a closed, outward-normal surface through an ordered array of cross-section rings
 * (each ring having identical radialSegs vertices). Enables tapered snouts, pinched waists,
 * keeled chest cavities, and flowing wolf fur silhouettes without primitive spheres/cylinders!
 */
function createLoftedGeometry(rings, radialSegs, capStart = true, capEnd = true) {
  const positions = [];
  const indices = [];
  const ringCount = rings.length;
  for (let i = 0; i < ringCount; i++) {
    const ring = rings[i];
    for (let j = 0; j < radialSegs; j++) {
      const p = ring[j];
      positions.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < ringCount - 1; i++) {
    const rowA = i * radialSegs;
    const rowB = (i + 1) * radialSegs;
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      const a = rowA + j;
      const b = rowA + jNext;
      const c = rowB + jNext;
      const d = rowB + j;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }
  if (capStart && ringCount > 0) {
    const center = new THREE.Vector3();
    for (let j = 0; j < radialSegs; j++) center.add(rings[0][j]);
    center.divideScalar(radialSegs);
    const cIdx = positions.length / 3;
    positions.push(center.x, center.y, center.z);
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      indices.push(cIdx, j, jNext);
    }
  }
  if (capEnd && ringCount > 0) {
    const last = ringCount - 1;
    const lastOff = last * radialSegs;
    const center = new THREE.Vector3();
    for (let j = 0; j < radialSegs; j++) center.add(rings[last][j]);
    center.divideScalar(radialSegs);
    const cIdx = positions.length / 3;
    positions.push(center.x, center.y, center.z);
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      indices.push(cIdx, lastOff + jNext, lastOff + j);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper to generate cross-section rings along an arbitrary curve profileFn(t) -> { center, tangent, ry, rz, ridgeSharp, furBump }.
 */
function buildSpineLoft(samples, radialSegs, profileFn) {
  const rings = [];
  const worldUp = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < samples; i++) {
    const t = i / (samples - 1);
    const prof = profileFn(t);
    const tangent = prof.tangent.clone().normalize();
    let binormal = new THREE.Vector3().crossVectors(tangent, worldUp);
    if (binormal.lengthSq() < 1e-5) binormal.set(0, 0, 1);
    binormal.normalize();
    const normal = new THREE.Vector3().crossVectors(binormal, tangent).normalize();

    const ring = [];
    for (let j = 0; j < radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      const cosT = Math.cos(theta); // +1 = dorsal top (+normal), -1 = ventral belly (-normal)
      const sinT = Math.sin(theta); // +1 = +Z flank, -1 = -Z flank
      let ry = cosT >= 0 ? (prof.ryTop ?? prof.ry) : (prof.ryBot ?? prof.ry);
      let rz = prof.rz;
      // Optional dorsal ridge pinch / sternal keel or jagged fur serration
      if (prof.dorsalPinch && cosT > 0.35) {
        rz *= (1 - prof.dorsalPinch * Math.pow((cosT - 0.35) / 0.65, 1.4));
      }
      if (prof.ventralFlat && cosT < -0.25) {
        ry *= (1 - prof.ventralFlat * Math.pow((-cosT - 0.25) / 0.75, 1.1));
      }
      if (prof.furRipple) {
        const w = Math.sin(t * 24 + j * 1.9) * prof.furRipple;
        ry += w * 0.5;
        rz += w * 0.4;
      }
      const p = prof.center.clone()
        .addScaledVector(normal, cosT * ry)
        .addScaledVector(binormal, sinT * rz);
      ring.push(p);
    }
    rings.push(ring);
  }
  return createLoftedGeometry(rings, radialSegs, true, true);
}

/**
 * Create curved layered armor mantle shell hugging a curved shoulder spine without blocky pipe bulk.
 */
function createFlushMantleShell(samples, spanHalfZ, archCurve, widthProfile, thickProfile) {
  const positions = [];
  const indices = [];
  const zSteps = 9;
  const cols = zSteps + 1;
  // Build top & underside vertices per (i, k) so armor has crisp beveled plate thickness
  const halfVerts = samples * cols;
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < samples; i++) {
      const t = i / (samples - 1);
      const center = archCurve.getPoint(t);
      const tang = archCurve.getTangent(t).normalize();
      const normal = new THREE.Vector3(-tang.y, tang.x, 0).normalize();
      const halfSpan = spanHalfZ(t);
      const thick = thickProfile(t);
      for (let k = 0; k <= zSteps; k++) {
        const u = (k / zSteps) * 2 - 1; // -1 .. +1
        const absU = Math.abs(u);
        const z = u * halfSpan;
        // Drapes downward cleanly over the flanks & tapers subtly toward spine
        const drapeDown = -Math.pow(absU, 1.45) * widthProfile(t);
        const edgeBevel = absU > 0.85 ? thick * 0.35 : thick;
        const offset = (side === 0 ? 0.55 : -0.45) * edgeBevel;
        const pt = center.clone()
          .addScaledVector(normal, offset + drapeDown)
          .add(new THREE.Vector3(0, 0, z));
        positions.push(pt.x, pt.y, pt.z);
      }
    }
  }
  // Stitch outer surface (side 0) & inner surface (side 1)
  for (let i = 0; i < samples - 1; i++) {
    for (let k = 0; k < zSteps; k++) {
      const a = i * cols + k, b = a + 1, c = (i + 1) * cols + k + 1, d = (i + 1) * cols + k;
      indices.push(a, d, b, b, d, c);
      const ia = halfVerts + a, ib = halfVerts + b, ic = halfVerts + c, id = halfVerts + d;
      indices.push(ia, ib, id, ib, ic, id);
    }
  }
  // Stitch front/back & lateral edges
  for (let i = 0; i < samples - 1; i++) {
    // Left flank edge (k = 0)
    const o0 = i * cols, o1 = (i + 1) * cols;
    const i0 = halfVerts + o0, i1 = halfVerts + o1;
    indices.push(o0, i0, o1, o1, i0, i1);
    // Right flank edge (k = zSteps)
    const ro0 = o0 + zSteps, ro1 = o1 + zSteps;
    const ri0 = halfVerts + ro0, ri1 = halfVerts + ro1;
    indices.push(ro0, ro1, ri0, ro1, ri1, ri0);
  }
  for (let k = 0; k < zSteps; k++) {
    // Back hem (i = 0)
    const o0 = k, o1 = k + 1, i0 = halfVerts + o0, i1 = halfVerts + o1;
    indices.push(o0, o1, i0, o1, i1, i0);
    // Front brow rim (i = samples - 1)
    const off = (samples - 1) * cols;
    const fo0 = off + k, fo1 = off + k + 1, fi0 = halfVerts + fo0, fi1 = halfVerts + fo1;
    indices.push(fo0, fi0, fo1, fo1, fi0, fi1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Slender sculpted crescent emblem extruded flat against armor mantle.
 */
function createCrescentMesh(outerR, innerR, offsetX, thickness, materialId, semanticId, name, opts = {}) {
  const shape = new THREE.Shape();
  const segs = 28;
  for (let i = 0; i <= segs; i++) {
    const a = -Math.PI * 0.78 + (i / segs) * (Math.PI * 1.56);
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const tipX = Math.cos(Math.PI * 0.78) * outerR;
  const tipY = Math.sin(Math.PI * 0.78) * outerR;
  for (let i = segs; i >= 0; i--) {
    const a = -Math.PI * 0.72 + (i / segs) * (Math.PI * 1.44);
    shape.lineTo(offsetX + Math.cos(a) * innerR, Math.sin(a) * innerR);
  }
  shape.lineTo(tipX, tipY);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false
  });
  geo.center();
  return makePart(geo, materialId, semanticId, name, opts);
}

/**
 * Create a curved fur/feather blade tuft for organic neck ruff, dorsal hackles & tail plumes.
 */
function createFurTuft(length, widthBase, depth, bendY, matId, semId, name, opts = {}) {
  const rings = [];
  const segs = 7;
  const rSegs = 6;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const w = widthBase * Math.pow(1 - t, 0.78) + 0.004;
    const d = depth * (1 - t * 0.85) + 0.003;
    const cx = -t * length;
    const cy = Math.pow(t, 1.5) * bendY;
    const ring = [];
    for (let j = 0; j < rSegs; j++) {
      const a = (j / rSegs) * Math.PI * 2;
      ring.push(new THREE.Vector3(cx, cy + Math.cos(a) * w, Math.sin(a) * d));
    }
    rings.push(ring);
  }
  return makePart(createLoftedGeometry(rings, rSegs, true, true), matId, semId, name, opts);
}

/* ============================================================================
 * 4. HIERARCHICAL DEADLY QUADRUPED WOLF RIG ASSEMBLY
 * ============================================================================ */

export function createMoonhowlQuadrupedRig() {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'MOONHOWL_QUADRUPED_ROOT';
  // Turn wolf Front-3/4 toward viewer (+Z) & combat target (+X) so face, eyes, chest & both legs read clearly!
  rootGroup.rotation.y = -0.92;

  const meshes = [];
  const addMesh = (parent, m) => {
    parent.add(m);
    meshes.push(m);
    return m;
  };

  // --- SKELETAL PIVOT HIERARCHY (Hunched Apex-Predator Dire Wolf Stance!) ---
  const pelvisPivot = new THREE.Group();
  pelvisPivot.position.set(-0.56, 0.72, 0.0);
  rootGroup.add(pelvisPivot);

  const chestPivot = new THREE.Group();
  chestPivot.position.set(0.66, 0.14, 0.0);
  pelvisPivot.add(chestPivot);

  // Stalking predator neck jutting LOW and FORWARD below towering hunched shoulder armor!
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0.32, -0.01, 0.0);
  chestPivot.add(neckPivot);

  const headPivot = new THREE.Group();
  headPivot.position.set(0.25, -0.03, 0.0);
  neckPivot.add(headPivot);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0.06, -0.10, 0.0);
  headPivot.add(jawPivot);

  // Towering hunched scapular shoulder armor mantle + sweeping dorsal spikes
  const crestPivot = new THREE.Group();
  crestPivot.position.set(0.0, 0.17, 0.0);
  chestPivot.add(crestPivot);

  const crescentPlatePivot = new THREE.Group();
  crescentPlatePivot.position.set(0.11, 0.21, 0.24);
  crestPivot.add(crescentPlatePivot);

  // Long sweeping 3-segment tail extending cleanly behind pelvis
  const tailBase = new THREE.Group();
  tailBase.position.set(-0.24, 0.06, 0.0);
  pelvisPivot.add(tailBase);
  const tailMid = new THREE.Group();
  tailMid.position.set(-0.34, -0.10, 0.0);
  tailBase.add(tailMid);
  const tailTip = new THREE.Group();
  tailTip.position.set(-0.32, 0.02, 0.0);
  tailMid.add(tailTip);

  // Forelimbs (broad stance; viewer-side crimson arm thrust forward in fierce slashing readiness!)
  const shoulderFR = new THREE.Group(); // Viewer-side Right Forelimb (CRIMSON PAW!)
  shoulderFR.position.set(0.10, -0.05, 0.25);
  chestPivot.add(shoulderFR);
  const elbowFR = new THREE.Group();
  elbowFR.position.set(-0.12, -0.30, 0.0);
  shoulderFR.add(elbowFR);
  const pawFR = new THREE.Group();
  pawFR.position.set(0.20, -0.34, 0.0);
  elbowFR.add(pawFR);

  const shoulderFL = new THREE.Group(); // Left Forelimb (planted cleanly to the far side of chest)
  shoulderFL.position.set(0.14, -0.04, -0.23);
  chestPivot.add(shoulderFL);
  const elbowFL = new THREE.Group();
  elbowFL.position.set(-0.10, -0.30, 0.0);
  shoulderFL.add(elbowFL);
  const pawFL = new THREE.Group();
  pawFL.position.set(0.22, -0.38, 0.0);
  elbowFL.add(pawFL);

  // Hindlimbs (broad stance, digitigrade thigh -> hock -> planted metatarsal)
  const hipHR = new THREE.Group();
  hipHR.position.set(-0.10, -0.04, 0.20);
  pelvisPivot.add(hipHR);
  const hockHR = new THREE.Group();
  hockHR.position.set(-0.18, -0.36, 0.0);
  hipHR.add(hockHR);
  const pawHR = new THREE.Group();
  pawHR.position.set(0.06, -0.38, 0.0);
  hockHR.add(pawHR);

  const hipHL = new THREE.Group();
  hipHL.position.set(0.02, -0.06, -0.17);
  pelvisPivot.add(hipHL);
  const hockHL = new THREE.Group();
  hockHL.position.set(-0.14, -0.36, 0.0);
  hipHL.add(hockHL);
  const pawHL = new THREE.Group();
  pawHL.position.set(0.06, -0.38, 0.0);
  hockHL.add(pawHL);

  // --- SOCKETS ---
  const sockets = {};
  const makeSocket = (parent, name, x, y, z) => {
    const s = new THREE.Object3D();
    s.name = name;
    s.position.set(x, y, z);
    parent.add(s);
    sockets[name] = s;
    return s;
  };
  makeSocket(pawFR, 'CRIMSON_PAW', 0.14, -0.08, 0.02);
  makeSocket(pawFL, 'LEFT_FOREPAW', 0.12, -0.06, 0.0);
  makeSocket(headPivot, 'MAW_MOUTH', 0.34, -0.11, 0.0);
  makeSocket(headPivot, 'EYE_ASTRAL', 0.12, 0.04, 0.11);
  makeSocket(crescentPlatePivot, 'CRESCENT_CREST', 0.0, 0.0, 0.05);
  makeSocket(chestPivot, 'CHEST_CORE', -0.04, 0.02, 0.0);
  makeSocket(tailTip, 'TAIL_TIP', -0.30, 0.18, 0.0);
  makeSocket(rootGroup, 'GROUND_ANCHOR', 0.0, 0.0, 0.0);

  // --- 1. CONTINUOUS ORGANIC TORSO: PELVIS -> TUCKED LOIN -> DEEP RIBCAGE ---
  // Note: Built across pelvisPivot so bending chestPitch/pelvisPitch pivots cleanly around waist,
  // using slender laterally-compressed cross-sections (`rz < ry`) with clear canine belly tuck!
  const loinCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.26, -0.04, 0.0), // Croup/rump back
    new THREE.Vector3(-0.04, 0.02, 0.0),  // Pelvis peak
    new THREE.Vector3(0.24, 0.09, 0.0),   // Tucked slender lumbar loin (wolf waist arch!)
    new THREE.Vector3(0.56, 0.14, 0.0)    // Blending into deep thoracic chest
  ]);
  const torsoSpineGeo = buildSpineLoft(18, 16, (t) => {
    const center = loinCurve.getPoint(t);
    const tangent = loinCurve.getTangent(t);
    // Croup -> Pinched narrow waist around t=0.45 -> Flaring into deep chest at t=1.0
    const waistDip = 1 - 0.36 * Math.exp(-Math.pow((t - 0.45) / 0.25, 2));
    const ryTop = (0.16 + t * 0.14) * waistDip;
    const ryBot = (0.12 + t * 0.16) * (1 - 0.48 * Math.exp(-Math.pow((t - 0.42) / 0.22, 2)));
    const rz = (0.17 + t * 0.09) * waistDip;
    return { center, tangent, ryTop, ryBot, rz, dorsalPinch: 0.28, furRipple: 0.012 };
  });
  addMesh(pelvisPivot, makePart(torsoSpineGeo, 'fur_charcoal', 'hindquarters', 'moonhowl_torso_loin'));

  // Deep laterally-narrow wolf thoracic chest + pectoral keel (anchored on chestPivot)
  const chestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, -0.02, 0.0),
    new THREE.Vector3(0.02, 0.02, 0.0),
    new THREE.Vector3(0.24, 0.00, 0.0),
    new THREE.Vector3(0.40, -0.06, 0.0)
  ]);
  const chestGeo = buildSpineLoft(16, 16, (t) => {
    const center = chestCurve.getPoint(t);
    const tangent = chestCurve.getTangent(t);
    const arch = Math.sin(t * Math.PI);
    return {
      center,
      tangent,
      ryTop: 0.22 + arch * 0.15,
      ryBot: 0.26 + arch * 0.14, // Deep wolf sternum keel!
      rz: 0.20 + arch * 0.07,    // Narrow laterally compressed ribcage!
      dorsalPinch: 0.34,
      furRipple: 0.014
    };
  });
  addMesh(chestPivot, makePart(chestGeo, 'fur_slate', 'torso_spine', 'moonhowl_deep_ribcage'));

  // Ventral sternum pectoral fur blades sweeping backward underneath chest
  for (let i = 0; i < 4; i++) {
    const tuft = createFurTuft(0.26 - i * 0.03, 0.055, 0.055, -0.05, i === 0 ? 'fur_silver' : 'fur_charcoal', 'neck_mane', `moonhowl_chest_ruff_${i}`);
    tuft.position.set(0.28 - i * 0.12, -0.26 + i * 0.04, 0.0);
    tuft.rotation.z = -0.35;
    addMesh(chestPivot, tuft);
  }

  // --- 2. TOWERING HUNCHED SCAPULAR PAULDRONS, DORSAL HACKLE BLADES & TWIN CRESCENTS ---
  // Arches decisively OVER the lowered snarling head just like moonhowl_concept.png!
  const mantleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, -0.12, 0.0),
    new THREE.Vector3(-0.22, 0.10, 0.0),
    new THREE.Vector3(0.04, 0.25, 0.0),
    new THREE.Vector3(0.26, 0.19, 0.0),
    new THREE.Vector3(0.38, 0.02, 0.0)
  ]);
  const mantleGeo = createFlushMantleShell(
    18,
    (t) => 0.15 + Math.sin(t * Math.PI) * 0.19,
    mantleCurve,
    (t) => 0.13 + Math.sin(t * Math.PI) * 0.14,
    (t) => 0.040 + Math.sin(t * Math.PI) * 0.022
  );
  addMesh(crestPivot, makePart(mantleGeo, 'armour_obsidian', 'shoulder_armor', 'moonhowl_shoulder_mantle', {
    partLayer: 'SHOULDER_ARMOR'
  }));

  // Gleaming Moonsteel Collar & Crest Ridge Trim framing the predator hunch
  const collarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.10, 0.21, 0.0),
    new THREE.Vector3(0.14, 0.24, 0.0),
    new THREE.Vector3(0.38, 0.03, 0.0)
  ]);
  const collarRimGeo = createFlushMantleShell(
    12,
    (t) => 0.18 + (1 - t) * 0.09,
    collarCurve,
    () => 0.09,
    () => 0.026
  );
  addMesh(crestPivot, makePart(collarRimGeo, 'armour_moonsteel', 'shoulder_armor', 'moonhowl_collar_trim', {
    partLayer: 'SHOULDER_ARMOR'
  }));

  // Sweeping Backward-Curved Razor Dorsal Hackle Blades along top shoulder ridge (sharper apex predator profile!)
  const dorsalBlades = [
    { x: -0.22, y: 0.14, z: 0.0,   len: 0.34, w: 0.062, rot: -0.52, mat: 'armour_moonsteel' },
    { x: -0.02, y: 0.25, z: 0.0,   len: 0.39, w: 0.066, rot: -0.62, mat: 'crescent_astral' },
    { x: 0.16,  y: 0.23, z: 0.0,   len: 0.34, w: 0.060, rot: -0.68, mat: 'armour_moonsteel' },
    { x: 0.04,  y: 0.21, z: 0.14,  len: 0.29, w: 0.052, rot: -0.46, mat: 'fur_silver' },
    { x: 0.04,  y: 0.21, z: -0.14, len: 0.29, w: 0.052, rot: -0.46, mat: 'fur_silver' }
  ];
  dorsalBlades.forEach((sp, i) => {
    const tuft = createFurTuft(sp.len, sp.w, 0.042, 0.05, sp.mat, 'neck_mane', `moonhowl_dorsal_spike_${i}`, {
      partLayer: i <= 2 ? 'SHOULDER_ARMOR' : 'BODY_ANATOMY'
    });
    tuft.position.set(sp.x, sp.y, sp.z);
    tuft.rotation.z = sp.rot;
    addMesh(crestPivot, tuft);
  });

  // Lower Lumbar Predator Spine Blades bridging the back into the spiked tail!
  const lumbarSpikes = [
    { x: 0.26,  y: 0.24, len: 0.22, rot: -0.48, mat: 'armour_moonsteel' },
    { x: 0.04,  y: 0.20, len: 0.20, rot: -0.56, mat: 'crescent_astral' },
    { x: -0.14, y: 0.14, len: 0.18, rot: -0.64, mat: 'armour_moonsteel' }
  ];
  lumbarSpikes.forEach((sp, i) => {
    const barb = createFurTuft(sp.len, 0.036, 0.024, 0.04, sp.mat, 'torso_spine', `moonhowl_lumbar_spike_${i}`);
    barb.position.set(sp.x, sp.y, 0.0);
    barb.rotation.z = sp.rot;
    addMesh(pelvisPivot, barb);
  });

  // Prominent Etched Lateral Shoulder Lunar Medallion Ring (embedded cleanly onto shoulder pauldron!)
  [1, -1].forEach((side) => {
    const suf = side > 0 ? 'R' : 'L';
    const medRing = makePart(new THREE.TorusGeometry(0.155, 0.022, 6, 24), 'armour_moonsteel', 'shoulder_armor', `moonhowl_medallion_${suf}`, {
      partLayer: 'SHOULDER_ARMOR'
    });
    medRing.position.set(0.02, -0.01, side * 0.25);
    medRing.rotation.y = side * 0.20;
    medRing.scale.set(1.0, 1.0, 0.55);
    addMesh(crestPivot, medRing);
  });

  // PROMINENT BACK CYCLONE RAZOR CIRCLES (Whirling Wind Chakram Saw-Discs perched cleanly along upper back!)
  function attachCycloneRazorCircle(parentGrp, radius, ox, oy, oz, rotY, rotX, suffix, isGlowingRim = true) {
    const discGrp = new THREE.Group();
    discGrp.position.set(ox, oy, oz);
    discGrp.rotation.y = rotY;
    discGrp.rotation.x = rotX;
    parentGrp.add(discGrp);

    // Inner luminous astral wind-core ring
    addMesh(discGrp, makePart(
      new THREE.TorusGeometry(radius * 0.46, 0.019, 6, 20),
      'crescent_astral', 'crescent_crest', `moonhowl_cyclone_core_${suffix}`,
      { partLayer: 'CRESCENT_ARMOR' }
    ));
    // Outer beveled moonsteel saw-circle rim
    addMesh(discGrp, makePart(
      new THREE.TorusGeometry(radius, 0.025, 6, 26),
      isGlowingRim ? 'crescent_astral' : 'armour_moonsteel', 'crescent_crest', `moonhowl_cyclone_ring_${suffix}`,
      { partLayer: 'CRESCENT_ARMOR' }
    ));
    // 6 razor-swept curved wind-scythe turbine blades spiraling aggressively around the chakram wheel!
    const bladeCount = 6;
    for (let b = 0; b < bladeCount; b++) {
      const ang = (b / bladeCount) * Math.PI * 2;
      const blade = createFurTuft(
        radius * 1.05, 0.040, 0.018, 0.068,
        b % 2 === 0 ? 'crescent_astral' : 'armour_moonsteel',
        'crescent_crest',
        `moonhowl_cyclone_blade_${suffix}_${b}`,
        { partLayer: 'CRESCENT_ARMOR' }
      );
      blade.position.set(Math.cos(ang) * radius * 0.96, Math.sin(ang) * radius * 0.96, 0.0);
      blade.rotation.z = ang + Math.PI * 0.72;
      discGrp.add(blade);
      meshes.push(blade);
    }
    return discGrp;
  }

  // Primary viewer-facing Back Cyclone Razor Circle (socket CRESCENT_CREST fires this chakram!)
  attachCycloneRazorCircle(crescentPlatePivot, 0.155, -0.02, 0.03, 0.02, 0.30, -0.06, 'R', true);
  // Central Dorsal Spine Cyclone Saw Halo arching prominently above wolf back!
  attachCycloneRazorCircle(crescentPlatePivot, 0.132, -0.22, 0.10, -0.22, 0.18, 0.12, 'DORSAL', true);
  // Far-side shoulder Cyclone Razor Circle
  attachCycloneRazorCircle(crescentPlatePivot, 0.135, -0.02, 0.02, -0.46, -0.26, 0.06, 'L', true);

  // --- 3. PROUD MUSCULAR NECK & CHISELED DIRE-WOLF SKULL / ALERT EARS / FANGED JAWS ---
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.0, 0.0),
    new THREE.Vector3(0.08, 0.03, 0.0),
    new THREE.Vector3(0.24, 0.04, 0.0)
  ]);
  const neckGeo = buildSpineLoft(10, 14, (t) => {
    const center = neckCurve.getPoint(t);
    const tangent = neckCurve.getTangent(t);
    return {
      center,
      tangent,
      ryTop: 0.21 - t * 0.05,
      ryBot: 0.20 - t * 0.04,
      rz: 0.20 - t * 0.04,
      dorsalPinch: 0.22,
      furRipple: 0.015
    };
  });
  addMesh(neckPivot, makePart(neckGeo, 'fur_slate', 'neck_mane', 'moonhowl_muscular_neck'));

  // Heavy fierce wolf cheek ruff & silver throat spikes sweeping sharply back
  [1, -1].forEach((side) => {
    const suf = side > 0 ? 'R' : 'L';
    for (let j = 0; j < 3; j++) {
      const ruff = createFurTuft(0.26 - j * 0.03, 0.056, 0.036, -0.02, j === 1 ? 'fur_silver' : 'fur_slate', 'neck_mane', `moonhowl_cheek_tuft_${suf}_${j}`);
      ruff.position.set(0.0 - j * 0.03, -0.01 - j * 0.04, side * (0.18 - j * 0.01));
      ruff.rotation.z = 0.24 + j * 0.14;
      ruff.rotation.y = side * -0.24;
      addMesh(headPivot, ruff);
    }
  });

  // SPLINE-LOFTED APEX DIRE-WOLF SKULL: Heavy dark-charcoal orbital scowl -> fierce long snarling snout!
  const skullCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.04, 0.0),
    new THREE.Vector3(0.04, 0.06, 0.0),
    new THREE.Vector3(0.20, 0.015, 0.0),
    new THREE.Vector3(0.38, -0.02, 0.0),
    new THREE.Vector3(0.56, -0.045, 0.0)
  ]);
  const skullGeo = buildSpineLoft(16, 14, (t) => {
    const center = skullCurve.getPoint(t);
    const tangent = skullCurve.getTangent(t);
    const cheekFlare = Math.exp(-Math.pow((t - 0.26) / 0.24, 2));
    const taper = Math.max(0.24, 1 - t * 0.74);
    return {
      center,
      tangent,
      ryTop: (0.155 + cheekFlare * 0.065) * taper,
      ryBot: (0.072 + cheekFlare * 0.030) * taper,
      rz: (0.175 + cheekFlare * 0.105) * taper,
      dorsalPinch: 0.34,
      ventralFlat: 0.45
    };
  });
  addMesh(headPivot, makePart(skullGeo, 'fur_charcoal', 'head_muzzle', 'moonhowl_wolf_skull'));

  // Heavy Scowling Moonsteel Brow Plates & BOTH Blazing Diamond-Slit Predator Eyes!
  [1, -1].forEach((side) => {
    const suf = side > 0 ? 'R' : 'L';
    const brow = createFurTuft(0.18, 0.032, 0.028, 0.025, 'armour_moonsteel', 'head_muzzle', `moonhowl_brow_ridge_${suf}`);
    brow.position.set(0.20, 0.092, side * 0.135);
    brow.rotation.z = Math.PI - 0.38;
    addMesh(headPivot, brow);

    const eye = makePart(new THREE.OctahedronGeometry(0.056, 1), 'eye_astral', 'eye_astral', `moonhowl_eye_${suf}`);
    eye.scale.set(1.75, 0.58, 0.65);
    eye.rotation.z = -0.38;
    eye.position.set(0.14, 0.046, side * 0.142);
    addMesh(headPivot, eye);
  });

  // Swept-Back Pinned Razor Wolf Ears (aggressive apex-predator ear angle!)
  [1, -1].forEach((side) => {
    const ear = createFurTuft(0.30, 0.052, 0.028, 0.02, 'fur_silver', 'head_muzzle', `moonhowl_ear_${side > 0 ? 'R' : 'L'}`);
    ear.position.set(-0.04, 0.15, side * 0.14);
    ear.rotation.z = -0.82; // Angled fiercely back-and-up like an attacking wolf!
    ear.rotation.x = side * -0.22;
    addMesh(headPivot, ear);
  });

  // Sharp Dark Wet Rhinarium Nose Tip
  const nose = makePart(new THREE.OctahedronGeometry(0.048, 1), 'armour_obsidian', 'head_muzzle', 'moonhowl_nose_tip');
  nose.scale.set(1.3, 0.85, 0.78);
  nose.position.set(0.53, -0.042, 0.0);
  addMesh(headPivot, nose);

  // MASSIVE SABER-CANINE FANGS + Prominent Razor Tooth Row
  [1, -1].forEach((side) => {
    const fang = makePart(new THREE.ConeGeometry(0.028, 0.165, 5), 'fang_ivory', 'jaw_fangs', `moonhowl_upper_fang_${side > 0 ? 'R' : 'L'}`);
    fang.rotation.z = Math.PI + 0.18;
    fang.position.set(0.43, -0.095, side * 0.050);
    addMesh(headPivot, fang);
  });
  for (let t = 0; t < 4; t++) {
    [1, -1].forEach((side) => {
      const tooth = makePart(new THREE.ConeGeometry(0.018, 0.072, 4), 'fang_ivory', 'jaw_fangs', `moonhowl_tooth_u_${t}_${side}`);
      tooth.rotation.z = Math.PI + 0.10;
      tooth.position.set(0.22 + t * 0.048, -0.078, side * 0.055);
      addMesh(headPivot, tooth);
    });
  }

  // Open Hinged Wolf Mandible (Lower Jaw) + Huge Lower Saber Fangs
  const jawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0.01, 0.0),
    new THREE.Vector3(0.16, -0.01, 0.0),
    new THREE.Vector3(0.40, 0.0, 0.0)
  ]);
  const jawGeo = buildSpineLoft(10, 10, (t) => ({
    center: jawCurve.getPoint(t),
    tangent: jawCurve.getTangent(t),
    ryTop: 0.040 * (1 - t * 0.45),
    ryBot: 0.050 * (1 - t * 0.42),
    rz: 0.094 * (1 - t * 0.54)
  }));
  addMesh(jawPivot, makePart(jawGeo, 'fur_charcoal', 'jaw_fangs', 'moonhowl_lower_mandible'));

  const mawCore = makePart(new THREE.BoxGeometry(0.28, 0.036, 0.078), 'maw_inner', 'jaw_fangs', 'moonhowl_maw_cavity');
  mawCore.position.set(0.16, 0.024, 0.0);
  addMesh(jawPivot, mawCore);

  [1, -1].forEach((side) => {
    const lFang = makePart(new THREE.ConeGeometry(0.025, 0.130, 5), 'fang_ivory', 'jaw_fangs', `moonhowl_lower_fang_${side > 0 ? 'R' : 'L'}`);
    lFang.rotation.z = -0.22;
    lFang.position.set(0.34, 0.062, side * 0.042);
    addMesh(jawPivot, lFang);
  });

  // --- 4. FOUR ORGANIC SPLINE-LOFTED DIGITIGRADE WOLF LIMBS (ZERO PEG CYLINDERS!) ---
  function buildForeleg(shoulderGroup, elbowGroup, pawGroup, isCrimson, suf) {
    const semLeg = isCrimson ? 'leg_front_right' : 'leg_front_left';
    const semPaw = isCrimson ? 'paw_crimson_right' : 'leg_front_left';
    const legLayer = isCrimson ? 'CRIMSON_PAW_CHAIN' : 'BODY_ANATOMY';

    // Muscular Humerus / Shoulder -> Elbow (curving slightly backward along ribcage!)
    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.04, 0.0),
      new THREE.Vector3(-0.07, -0.13, 0.0),
      new THREE.Vector3(-0.14, -0.30, 0.0)
    ]);
    const upperGeo = buildSpineLoft(10, 12, (t) => ({
      center: upperCurve.getPoint(t),
      tangent: upperCurve.getTangent(t),
      ry: 0.105 - t * 0.032,
      rz: 0.082 - t * 0.024,
      furRipple: 0.008
    }));
    addMesh(shoulderGroup, makePart(upperGeo, 'fur_slate', semLeg, `moonhowl_fupper_${suf}`, {
      partLayer: isCrimson ? 'CRIMSON_PAW_CHAIN' : 'BODY_ANATOMY'
    }));

    // Sleek Elbow Fur Feathering projecting cleanly backward at the elbow point!
    const elbowTuft = createFurTuft(0.14, 0.036, 0.026, -0.02, 'fur_silver', semLeg, `moonhowl_felbow_tuft_${suf}`);
    elbowTuft.position.set(-0.02, 0.0, 0.0);
    elbowTuft.rotation.z = 0.25;
    addMesh(elbowGroup, elbowTuft);

    // Forearm Radius/Ulna -> Wrist Carpus -> Sloped Pastern!
    // For Crimson Right Forelimb, split seamlessly across upper-dark -> hot arterial crimson fade (no blunt red cuff!)
    if (isCrimson) {
      const upperArmSeg = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 0.0, 0.0),
        new THREE.Vector3(0.07, -0.10, 0.0),
        new THREE.Vector3(0.12, -0.19, 0.0)
      ]);
      const seg1Geo = buildSpineLoft(7, 12, (t) => ({
        center: upperArmSeg.getPoint(t),
        tangent: upperArmSeg.getTangent(t),
        ry: 0.078 - t * 0.012,
        rz: 0.064 - t * 0.008,
        furRipple: 0.007
      }));
      addMesh(elbowGroup, makePart(seg1Geo, 'paw_crimson_dim', semLeg, `moonhowl_fforearm_dim_${suf}`, { partLayer: legLayer }));

      const lowerArmSeg = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.11, -0.17, 0.0),
        new THREE.Vector3(0.16, -0.26, 0.0),
        new THREE.Vector3(0.20, -0.34, 0.0)
      ]);
      const seg2Geo = buildSpineLoft(8, 12, (t) => ({
        center: lowerArmSeg.getPoint(t),
        tangent: lowerArmSeg.getTangent(t),
        ry: 0.090 - t * 0.006,
        rz: 0.076 + Math.sin(t * Math.PI) * 0.014,
        furRipple: 0.008
      }));
      addMesh(elbowGroup, makePart(seg2Geo, 'paw_crimson', semPaw, `moonhowl_fforearm_lit_${suf}`, { partLayer: legLayer }));
    } else {
      const foreCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 0.0, 0.0),
        new THREE.Vector3(0.11, -0.18, 0.0),
        new THREE.Vector3(0.22, -0.38, 0.0)
      ]);
      const foreGeo = buildSpineLoft(10, 12, (t) => ({
        center: foreCurve.getPoint(t),
        tangent: foreCurve.getTangent(t),
        ry: 0.082 - t * 0.016,
        rz: 0.066 - t * 0.012,
        furRipple: 0.007
      }));
      addMesh(elbowGroup, makePart(foreGeo, 'fur_charcoal', semLeg, `moonhowl_fforearm_${suf}`, { partLayer: legLayer }));
    }

    // Heavy Beastly Slashing Lupine Wolf Paw & 4 Long Dagger Talons
    const pawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.02, 0.0),
      new THREE.Vector3(0.07, -0.02, 0.0),
      new THREE.Vector3(0.14, -0.06, 0.0)
    ]);
    const pawGeo = buildSpineLoft(7, 10, (t) => ({
      center: pawCurve.getPoint(t),
      tangent: pawCurve.getTangent(t),
      ryTop: isCrimson ? 0.084 * (1 - t * 0.30) : 0.056 * (1 - t * 0.35),
      ryBot: isCrimson ? 0.054 * (1 - t * 0.30) : 0.038 * (1 - t * 0.35),
      rz: (isCrimson ? 0.110 : 0.072) * (1 - t * 0.28)
    }));
    addMesh(pawGroup, makePart(pawGeo, isCrimson ? 'paw_crimson' : 'fur_silver', semPaw, `moonhowl_fpaw_${suf}`, { partLayer: legLayer }));

    for (let c = 0; c < 4; c++) {
      const spreadZ = (c - 1.5) * (isCrimson ? 0.054 : 0.038);
      const talon = makePart(new THREE.ConeGeometry(isCrimson ? 0.022 : 0.015, isCrimson ? 0.21 : 0.12, 5), isCrimson ? 'claw_crimson' : 'claw_steel', semPaw, `moonhowl_fclaw_${suf}_${c}`, {
        partLayer: legLayer
      });
      talon.rotation.z = -Math.PI * (isCrimson ? 0.66 : 0.56);
      talon.position.set(0.18 + (c === 1 || c === 2 ? 0.025 : 0), -0.10, spreadZ);
      addMesh(pawGroup, talon);
    }
  }
  buildForeleg(shoulderFR, elbowFR, pawFR, true, 'FR');
  buildForeleg(shoulderFL, elbowFL, pawFL, false, 'FL');

  function buildHindleg(hipGroup, hockGroup, pawGroup, suf, semId) {
    // True Canine Hindleg: Broad forward-swept Femur -> tucked Stifle -> angled Gaskin -> sharp backward Hock!
    const upperHindCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.04, 0.0),   // Pelvis hip joint
      new THREE.Vector3(0.08, -0.14, 0.0),  // Forward-angled muscular femur / stifle knee
      new THREE.Vector3(-0.06, -0.26, 0.0), // Sweeping back along gaskin tibia
      new THREE.Vector3(-0.18, -0.36, 0.0)  // Prominent sharp backward-pointing HOCK!
    ]);
    const upperHindGeo = buildSpineLoft(12, 12, (t) => ({
      center: upperHindCurve.getPoint(t),
      tangent: upperHindCurve.getTangent(t),
      ry: t < 0.45 ? (0.145 - t * 0.12) : (0.092 - (t - 0.45) * 0.075),
      rz: t < 0.45 ? (0.105 - t * 0.08) : (0.068 - (t - 0.45) * 0.042),
      furRipple: 0.008
    }));
    addMesh(hipGroup, makePart(upperHindGeo, 'fur_charcoal', semId, `moonhowl_hthigh_${suf}`));

    // Sharp hock heel fur spur pointing backward
    const hockSpur = createFurTuft(0.11, 0.032, 0.024, 0.01, 'fur_silver', semId, `moonhowl_hhock_spur_${suf}`);
    hockSpur.position.set(0.0, 0.0, 0.0);
    hockSpur.rotation.z = 0.12;
    addMesh(hockGroup, hockSpur);

    // Tall slender Metatarsal cannon sloping gently forward-down to planted digits
    const metaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.04, -0.19, 0.0),
      new THREE.Vector3(0.06, -0.38, 0.0)
    ]);
    const metaGeo = buildSpineLoft(9, 10, (t) => ({
      center: metaCurve.getPoint(t),
      tangent: metaCurve.getTangent(t),
      ry: 0.056 - t * 0.010,
      rz: 0.048 - t * 0.008
    }));
    addMesh(hockGroup, makePart(metaGeo, 'fur_slate', semId, `moonhowl_hmeta_${suf}`));

    // Digitigrade Hind Paw & 3 Forward Claws
    const hpawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.01, 0.0),
      new THREE.Vector3(0.07, -0.02, 0.0),
      new THREE.Vector3(0.13, -0.03, 0.0)
    ]);
    const hpawGeo = buildSpineLoft(6, 10, (t) => ({
      center: hpawCurve.getPoint(t),
      tangent: hpawCurve.getTangent(t),
      ry: 0.044 * (1 - t * 0.35),
      rz: 0.056 * (1 - t * 0.3)
    }));
    addMesh(pawGroup, makePart(hpawGeo, 'fur_silver', semId, `moonhowl_hpaw_${suf}`));

    for (let c = 0; c < 3; c++) {
      const hclaw = makePart(new THREE.ConeGeometry(0.013, 0.095, 4), 'claw_steel', semId, `moonhowl_hclaw_${suf}_${c}`);
      hclaw.rotation.z = -Math.PI * 0.54;
      hclaw.position.set(0.14, -0.03, (c - 1) * 0.032);
      addMesh(pawGroup, hclaw);
    }
  }
  buildHindleg(hipHR, hockHR, pawHR, 'HR', 'leg_hind_right');
  buildHindleg(hipHL, hockHL, pawHL, 'HL', 'leg_hind_left');

  // --- 5. LETHAL SPIKED RAZOR-BARB WHIP TAIL (Serrated Moonsteel & Astral Wind-Scythe Tail!) ---
  const tSeg1Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.0, 0.0),
    new THREE.Vector3(-0.16, -0.08, 0.0),
    new THREE.Vector3(-0.34, -0.12, 0.0)
  ]);
  addMesh(tailBase, makePart(buildSpineLoft(8, 10, (t) => ({
    center: tSeg1Curve.getPoint(t),
    tangent: tSeg1Curve.getTangent(t),
    ry: 0.068 + t * 0.020,
    rz: 0.058 + t * 0.014,
    furRipple: 0.012
  })), 'fur_charcoal', 'tail_bush', 'moonhowl_tail_seg1'));

  // Tail Base Dorsal & Lateral Razor Barbs
  [
    { x: -0.09, y: 0.02,  z: 0.0,   len: 0.22, w: 0.036, rz: -0.92, ry: 0.0,   mat: 'armour_moonsteel' },
    { x: -0.24, y: -0.04, z: 0.0,   len: 0.25, w: 0.038, rz: -0.82, ry: 0.0,   mat: 'crescent_astral' },
    { x: -0.18, y: -0.06, z: 0.065, len: 0.20, w: 0.028, rz: -0.35, ry: -0.48, mat: 'armour_moonsteel' },
    { x: -0.18, y: -0.06, z: -0.065,len: 0.20, w: 0.028, rz: -0.35, ry: 0.48,  mat: 'armour_moonsteel' }
  ].forEach((sp, i) => {
    const spike = createFurTuft(sp.len, sp.w, 0.022, 0.045, sp.mat, 'tail_bush', `moonhowl_tail_base_spike_${i}`);
    spike.position.set(sp.x, sp.y, sp.z);
    spike.rotation.z = sp.rz;
    spike.rotation.y = sp.ry;
    addMesh(tailBase, spike);
  });

  const tSeg2Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(-0.16, -0.03, 0.0),
    new THREE.Vector3(-0.32, -0.02, 0.0)
  ]);
  addMesh(tailMid, makePart(buildSpineLoft(8, 10, (t) => ({
    center: tSeg2Curve.getPoint(t),
    tangent: tSeg2Curve.getTangent(t),
    ry: 0.082 + Math.sin(t * Math.PI) * 0.020,
    rz: 0.064,
    furRipple: 0.014
  })), 'fur_slate', 'tail_bush', 'moonhowl_tail_seg2'));

  // Tail Mid Serrated Dorsal & Ventral Wind-Razor Spikes (bristling predator tail!)
  [
    { x: -0.06, y: 0.06,  z: 0.0,   len: 0.26, w: 0.040, rz: -0.78, ry: 0.0,   mat: 'armour_moonsteel' },
    { x: -0.19, y: 0.06,  z: 0.0,   len: 0.28, w: 0.042, rz: -0.68, ry: 0.0,   mat: 'crescent_astral' },
    { x: -0.14, y: -0.07, z: 0.0,   len: 0.21, w: 0.032, rz: 0.62,  ry: 0.0,   mat: 'armour_moonsteel' },
    { x: -0.22, y: 0.01,  z: 0.068, len: 0.23, w: 0.030, rz: -0.28, ry: -0.52, mat: 'crescent_astral' },
    { x: -0.22, y: 0.01,  z: -0.068,len: 0.23, w: 0.030, rz: -0.28, ry: 0.52,  mat: 'crescent_astral' }
  ].forEach((sp, i) => {
    const spike = createFurTuft(sp.len, sp.w, 0.022, 0.04, sp.mat, 'tail_bush', `moonhowl_tail_mid_spike_${i}`);
    spike.position.set(sp.x, sp.y, sp.z);
    spike.rotation.z = sp.rz;
    spike.rotation.y = sp.ry;
    addMesh(tailMid, spike);
  });

  // Lethal Forked Moonsteel / Astral-Wind Scythe Spear Tail Tip (curved razor prongs + serrated spikes!)
  const tailPlume = createFurTuft(0.32, 0.074, 0.044, 0.17, 'fur_silver', 'tail_bush', 'moonhowl_tail_tip_plume');
  tailPlume.position.set(0.0, 0.0, 0.0);
  addMesh(tailTip, tailPlume);

  const tailScytheUpper = createFurTuft(0.36, 0.048, 0.022, 0.20, 'crescent_astral', 'tail_bush', 'moonhowl_tail_scythe_upper');
  tailScytheUpper.position.set(-0.02, 0.05, 0.0);
  tailScytheUpper.rotation.z = -0.32;
  addMesh(tailTip, tailScytheUpper);

  const tailScytheLower = createFurTuft(0.28, 0.042, 0.020, -0.08, 'armour_moonsteel', 'tail_bush', 'moonhowl_tail_scythe_lower');
  tailScytheLower.position.set(-0.05, -0.04, 0.0);
  tailScytheLower.rotation.z = 0.42;
  addMesh(tailTip, tailScytheLower);

  [1, -1].forEach((side) => {
    const sideBarb = createFurTuft(0.25, 0.032, 0.018, 0.12, 'crescent_astral', 'tail_bush', `moonhowl_tail_tip_barb_${side > 0 ? 'R' : 'L'}`);
    sideBarb.position.set(-0.06, 0.02, side * 0.048);
    sideBarb.rotation.y = -side * 0.44;
    sideBarb.rotation.z = -0.22;
    addMesh(tailTip, sideBarb);
  });

  const bones = {
    rootGroup,
    pelvisPivot,
    chestPivot,
    neckPivot,
    headPivot,
    jawPivot,
    crestPivot,
    crescentPlatePivot,
    tailBase,
    tailMid,
    tailTip,
    shoulderFR, elbowFR, pawFR,
    shoulderFL, elbowFL, pawFL,
    hipHR, hockHR, pawHR,
    hipHL, hockHL, pawHL
  };

  // Capture base rest transforms
  const neutralPose = {};
  for (const [k, obj] of Object.entries(bones)) {
    neutralPose[k] = {
      pos: obj.position.toArray(),
      rot: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
      scale: obj.scale.toArray()
    };
  }

  // Apply hunched stalking Front-3/4 predator wolf stance matching moonhowl_concept.png:
  // Towering spiked shoulders loom high above lowered glaring fanged head,
  // massive crimson clawed right forelimb raised menacingly forward, curved tail behind!
  applyMoonhowlPose(bones, neutralPose, {
    bodyDy: 0.0,
    chestPitch: -0.04,
    neckPitch: -0.08,
    headPitch: 0.06,
    jawOpen: 0.78,
    shoulderFRRotZ: 0.34,
    elbowFRRotZ: 0.08,
    pawFRRotZ: -0.32,
    shoulderFLRotZ: 0.28,
    elbowFLRotZ: -0.18,
    hipHRRotZ: 0.12,
    hockHRRotZ: -0.10,
    hipHLRotZ: -0.14,
    hockHLRotZ: 0.10,
    tailBaseRotZ: 0.12,
    tailMidRotZ: 0.20,
    tailTipRotZ: 0.28
  });

  for (const [k, obj] of Object.entries(bones)) {
    neutralPose[k] = {
      pos: obj.position.toArray(),
      rot: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
      scale: obj.scale.toArray()
    };
  }

  rootGroup.updateMatrixWorld(true);

  return {
    rootGroup,
    bones,
    neutralPose,
    sockets,
    meshes
  };
}

export function resetMoonhowlToNeutral(rig) {
  for (const [k, st] of Object.entries(rig.neutralPose)) {
    const obj = rig.bones[k];
    if (!obj) continue;
    obj.position.fromArray(st.pos);
    obj.rotation.set(st.rot[0], st.rot[1], st.rot[2]);
    obj.scale.fromArray(st.scale);
  }
  rig.bones.crescentPlatePivot.visible = true;
}

export function applyMoonhowlPose(bones, basePose, p = {}) {
  if (basePose) {
    for (const [k, st] of Object.entries(basePose)) {
      const obj = bones[k];
      if (!obj) continue;
      obj.position.fromArray(st.pos);
      obj.rotation.set(st.rot[0], st.rot[1], st.rot[2]);
      obj.scale.fromArray(st.scale);
    }
  }
  bones.pelvisPivot.position.x += p.bodyDx || 0;
  bones.pelvisPivot.position.y += p.bodyDy || 0;
  bones.pelvisPivot.rotation.z += p.pelvisPitch || 0;
  bones.chestPivot.rotation.z += p.chestPitch || 0;
  bones.chestPivot.rotation.y += p.chestYaw || 0;
  bones.neckPivot.rotation.z += p.neckPitch || 0;
  bones.headPivot.rotation.z += p.headPitch || 0;
  bones.headPivot.rotation.y += p.headYaw || 0;
  bones.jawPivot.rotation.z = -(p.jawOpen ?? 0.52);
  bones.crestPivot.rotation.z += p.crestPitch || 0;

  bones.shoulderFR.rotation.z += p.shoulderFRRotZ || 0;
  bones.shoulderFR.rotation.x += p.shoulderFRRotX || 0;
  bones.elbowFR.rotation.z += p.elbowFRRotZ || 0;
  bones.pawFR.rotation.z += p.pawFRRotZ || 0;

  bones.shoulderFL.rotation.z += p.shoulderFLRotZ || 0;
  bones.elbowFL.rotation.z += p.elbowFLRotZ || 0;
  bones.pawFL.rotation.z += p.pawFLRotZ || 0;

  bones.hipHR.rotation.z += p.hipHRRotZ || 0;
  bones.hockHR.rotation.z += p.hockHRRotZ || 0;
  bones.hipHL.rotation.z += p.hipHLRotZ || 0;
  bones.hockHL.rotation.z += p.hockHLRotZ || 0;

  bones.tailBase.rotation.z += p.tailBaseRotZ || 0;
  bones.tailMid.rotation.z += p.tailMidRotZ || 0;
  bones.tailTip.rotation.z += p.tailTipRotZ || 0;

  bones.crescentPlatePivot.rotation.z += p.crestSpin || 0;
  bones.crescentPlatePivot.visible = !p.hideCrescentCrest;
}

export function sampleMoonhowlSockets(rig, camera, width, height, cols = 128, rows = 74) {
  rig.rootGroup.updateMatrixWorld(true);
  const out = {};
  const v = new THREE.Vector3();
  for (const [name, obj] of Object.entries(rig.sockets)) {
    obj.getWorldPosition(v);
    const world = [Number(v.x.toFixed(4)), Number(v.y.toFixed(4)), Number(v.z.toFixed(4))];
    v.project(camera);
    const px = Number(((v.x * 0.5 + 0.5) * (width - 1)).toFixed(1));
    const py = Number(((0.5 - v.y * 0.5) * (height - 1)).toFixed(1));
    const cell = [Number(((px / (width - 1)) * (cols - 1)).toFixed(2)), Number(((py / (height - 1)) * (rows - 1)).toFixed(2))];
    out[name] = { world, pixel: [Math.round(px), Math.round(py)], cell };
  }
  return out;
}
