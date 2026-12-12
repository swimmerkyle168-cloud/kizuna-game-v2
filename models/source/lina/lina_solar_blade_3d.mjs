/**
 * KIZUNA BOSS #2: LINA REVERSE — THE PRINCESS FIRE MAIDEN (TRUE 3D XYZ V13 ORGANIC LIVING FLAMES RIG)
 *
 * Concept Authority: Roster_reference_sheet_c13de4ce.png (PYRE) + Fire Maiden Princess Direction
 * Canonical Right-Handed XYZ Model Space:
 *   +Y = Up (Nezha Wind-Fire Wheels skim ground plane y = 0.0, bare soles hover at y ~ 0.06m, crown apex at y ~ 2.13m)
 *   +Z = Forward / Aim Axis (faces viewer in SOUTH view)
 *   +X = Character's LEFT side (raised spell-casting Left Hand holding LEFT_HAND_ORB)
 *   -X = Character's RIGHT side (sword-wielding Right Hand gripping slender royal Solar Blade)
 *
 * V13 Organic Living Flame Architecture (ZERO geometric triangles!):
 *   1. Radiant Princess Face & Bare Shoulders: clean porcelain maiden face, golden tiara,
 *      visible sculpted collarbones, bare shoulders (no pauldrons), sweetheart crimson-gold bodice.
 *   2. Organic Living Flame Hair + Super-Saiyan OHK Ascension: silky fiery hair cascading cleanly
 *      behind her temples & back, layered with 7 S-curved tapered curling 3D fire-ribbons
 *      (bank: 'flame', detailPattern: 'living_flame') that flicker & dance every frame and rise
 *      straight upward like a roaring Super-Saiyan torch during A07 OHK!
 *   3. Cloak of Living Flames: billowing multi-layered curtain of dancing ASCII fire (`S s ~ ^ ' *`)
 *      draped from her upper back (below bare shoulders) with S-curved curling flame tendrils rising
 *      organically along its edges — ZERO stiff spikes or triangles!
 *   4. Flame-Embroidered Princess Skirt: wavy upward-licking golden-orange fire tongues woven
 *      directly into the lower crimson skirt fabric (`detailPattern: 'skirt_flames'`) + delicate
 *      curling hem wisps.
 *   5. Slender Royal Solar Blade: razor-tapered aristocratic longsword with swept phoenix-wing guard.
 */
import * as THREE from 'three';
import {
  createHumanoidSkeleton,
  captureRestPose,
  applyAnatomicalPose,
  makePartMesh,
  createTaperedLimbGeo,
  createUpwardLatheGeo,
  createCurvedPanelGeo,
  createExtrudedGeo,
  buildSculptedHeadParts,
  assertRigFinite
} from '../../../scripts/lib/kizuna_3d_skeletal_engine.mjs';

const LINA_MATS = {
  skin:          { baseHex: '#eabfa0', shadowHex: '#b46949', hiHex: '#fce4d2', bank: 'skin' },
  skinBright:    { baseHex: '#f1ccb0', shadowHex: '#c07454', hiHex: '#fff0e2', bank: 'skin' },
  eyeGold:       { baseHex: '#fef08a', shadowHex: '#eab308', hiHex: '#ffffff', bank: 'glow', emissive: true },
  // Rich auburn-scarlet fiery hair with clear sculpted shadow planes & selective flame-gold highlights
  hairMain:      { baseHex: '#ea4c1e', shadowHex: '#8c1414', hiHex: '#fb923c', accentHex: '#fef08a', bank: 'hair', detailPattern: 'hair_waves' },
  hairDeep:      { baseHex: '#c82418', shadowHex: '#6e0d12', hiHex: '#ea580c', accentHex: '#fde047', bank: 'hair', detailPattern: 'hair_waves' },
  livingFlame:   { baseHex: '#f97316', shadowHex: '#b91c1c', hiHex: '#fef08a', accentHex: '#ffffff', bank: 'flame', detailPattern: 'living_flame', emissive: true },
  flameDeep:     { baseHex: '#dc2626', shadowHex: '#7f1d1d', hiHex: '#fb923c', accentHex: '#fde047', bank: 'flame', detailPattern: 'living_flame', emissive: true },
  wingFlameCore:   { baseHex: '#fb923c', shadowHex: '#ea580c', hiHex: '#fef9c3', accentHex: '#ffffff', bank: 'flame', detailPattern: 'wing_flame', emissive: true },
  wingFlameBright: { baseHex: '#f97316', shadowHex: '#dc2626', hiHex: '#fde047', accentHex: '#fef9c3', bank: 'flame', detailPattern: 'wing_flame', emissive: true },
  // Regal crimson & metallic gold battle dress with clean shading separation (never washed out white)
  bodiceRed:     { baseHex: '#cf2328', shadowHex: '#6c0d14', hiHex: '#f87148', accentHex: '#fde047', bank: 'armor', detailPattern: 'filigree' },
  armorBronze:   { baseHex: '#b84e24', shadowHex: '#5c1c12', hiHex: '#ea8c42', accentHex: '#fde047', bank: 'armor', detailPattern: 'filigree' },
  goldFiligree:  { baseHex: '#eab308', shadowHex: '#854d0e', hiHex: '#fef08a', bank: 'gold' },
  rubyGem:       { baseHex: '#f43f5e', shadowHex: '#9f1239', hiHex: '#ffe4e6', bank: 'glow', emissive: true },
  dressCrimson:  { baseHex: '#c81e24', shadowHex: '#660b12', hiHex: '#ef4444', accentHex: '#facc15', bank: 'cloth', detailPattern: 'skirt_flames' },
  dressLining:   { baseHex: '#d97706', shadowHex: '#78350f', hiHex: '#fde047', bank: 'gold' },
  bootLeather:   { baseHex: '#9f2c20', shadowHex: '#4f1210', hiHex: '#ea580c', accentHex: '#fde047', bank: 'armor', detailPattern: 'filigree' },
  // Incandescent slender royal solar sword
  bladeSteel:    { baseHex: '#fde68a', shadowHex: '#b45309', hiHex: '#ffffff', accentHex: '#ffffff', bank: 'metal', detailPattern: 'blade_runes', emissive: true },
  bladeEdgeRed:  { baseHex: '#ef4444', shadowHex: '#991b1b', hiHex: '#fef08a', bank: 'glow', emissive: true },
  bladeCore:     { baseHex: '#fef9c3', shadowHex: '#f97316', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

export const LINA_CAMERA_SPEC = {
  target: [0.0, 1.28, 0.0],
  halfHeight: 1.50,
  elevationDeg: 13
};

/**
 * Builds an organic, S-curved, twisting, smoothly tapered 3D flame tendril (ZERO stiff triangles!).
 * Starts warm & fuller at the root, undulates in a sinuous 3D flame S-wave, and tapers into a wispy curling fire tip!
 */
function createCurlingFlameStrandGeo(length, baseRadius, ampX = 0.08, ampZ = 0.06, curls = 1.6, phase = 0.0, segsY = 12, segsR = 6) {
  const geo = new THREE.BufferGeometry();
  const pos = [];
  const idx = [];
  for (let iy = 0; iy <= segsY; iy++) {
    const t = iy / segsY;
    const y = t * length;
    const cx = Math.sin(t * Math.PI * curls + phase) * ampX * Math.pow(t, 0.80);
    const cz = Math.cos(t * Math.PI * curls * 0.82 + phase * 0.7) * ampZ * Math.pow(t, 0.85) - ampZ * 0.35 * t;
    // Organic flame taper: slightly full near base (t ~ 0.16), smooth wispy needle tip (t -> 1.0)
    const bulb = Math.sin(Math.min(1, t * 2.4) * Math.PI * 0.5);
    const taper = Math.pow(1 - t, 1.28);
    const r = Math.max(0.005, baseRadius * (0.35 + 0.72 * bulb) * taper);
    for (let ir = 0; ir <= segsR; ir++) {
      const a = (ir / segsR) * Math.PI * 2;
      pos.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * 0.85);
    }
  }
  for (let iy = 0; iy < segsY; iy++) {
    for (let ir = 0; ir < segsR; ir++) {
      const a = iy * (segsR + 1) + ir;
      const b = a + 1;
      const c = a + (segsR + 1);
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
 * Builds an organic rippling flame-curtain panel whose lower hem undulates in rising licking wave tongues
 * (looks like a flowing sheet of living fire, NEVER a straight-cut rectangle or stiff triangle!).
 */
function createRipplingFlameCurtainGeo(widthFn, curveZFn, curveXFn, height, waveCount = 3.0, waveAmp = 0.14, segsY = 10, segsX = 8, archDepth = -0.075) {
  const geo = new THREE.BufferGeometry();
  const pos = [];
  const idx = [];
  for (let iy = 0; iy <= segsY; iy++) {
    const v = iy / segsY;
    const w = widthFn(v);
    const cz = curveZFn(v);
    const cx = curveXFn(v);
    for (let ix = 0; ix <= segsX; ix++) {
      const u = ix / segsX;
      // Scalloped licking flame hem along bottom (v -> 1) + organic side ripple
      const hemScallop = Math.pow(v, 1.8) * Math.sin(u * Math.PI * waveCount) * waveAmp;
      const sideFlutter = Math.sin(v * Math.PI * 2.5 + u * Math.PI) * 0.035 * v;
      const y = -v * height + hemScallop;
      const lx = (u - 0.5) * w + sideFlutter;
      const arch = Math.cos((u - 0.5) * Math.PI) * archDepth + Math.sin(u * Math.PI * waveCount + v * 3.2) * 0.028 * v;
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

export function createLinaSolarBladeRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.44,
    spineH: 0.20,
    chestH: 0.22,
    neckY: 0.27,
    shoulderX: 0.178,
    shoulderY: 0.195,
    upperArmL: 0.35,
    forearmL: 0.33,
    hipX: 0.102,
    thighL: 0.565,
    calfL: 0.555
  });

  const { bones, addBone, addSocket } = rig;

  // ==========================================================================
  // 1. REGAL BATTLE DRESS SCULPTED BODICE, COLLARBONES & HOURGLASS CORSET
  // ==========================================================================
  const hipCorsetGeo = createUpwardLatheGeo(
    [[0.0, 0.146], [0.35, 0.130], [0.75, 0.104], [1.0, 0.088]],
    0.27, 16, 1.06, 0.78
  );
  const hipCorset = makePartMesh(hipCorsetGeo, LINA_MATS.bodiceRed, 'LINA_CORSET_WAIST', { partLayer: 'BODY' });
  hipCorset.position.set(0, -0.06, 0);
  bones.pelvis.add(hipCorset);

  const spineCorsetGeo = createUpwardLatheGeo(
    [[0.0, 0.102], [0.34, 0.084], [0.70, 0.114], [1.0, 0.146]],
    0.36, 16, 1.06, 0.80
  );
  const spineCorset = makePartMesh(spineCorsetGeo, LINA_MATS.bodiceRed, 'LINA_SPINE_CORSET', { partLayer: 'BODY' });
  spineCorset.position.set(0, -0.09, 0.005);
  bones.spine.add(spineCorset);

  for (const sgn of [-1, 1]) {
    const stayCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.042, -0.05, 0.082),
      new THREE.Vector3(sgn * 0.036, 0.06, 0.084),
      new THREE.Vector3(sgn * 0.064, 0.21, 0.106)
    ]);
    bones.spine.add(makePartMesh(new THREE.TubeGeometry(stayCurve, 8, 0.011, 6, false), LINA_MATS.goldFiligree, 'LINA_SPINE_FILIGREE', { partLayer: 'BODY' }));
  }

  const beltGeo = new THREE.TorusGeometry(0.128, 0.020, 8, 18);
  beltGeo.rotateX(Math.PI * 0.5);
  beltGeo.scale(1.06, 1.0, 0.79);
  const belt = makePartMesh(beltGeo, LINA_MATS.goldFiligree, 'LINA_BELT_BUCKLE', { partLayer: 'BODY' });
  belt.position.set(0, 0.06, 0.008);
  bones.pelvis.add(belt);

  const buckleGem = makePartMesh(new THREE.OctahedronGeometry(0.038, 0), LINA_MATS.rubyGem, 'LINA_BELT_GEM', { partLayer: 'BODY' });
  buckleGem.position.set(0, 0.05, 0.112);
  bones.pelvis.add(buckleGem);

  // Regal sculpted sweetheart bodice (clear hourglass taper & clean bustline shaping)
  const bodiceGeo = createUpwardLatheGeo(
    [[0.0, 0.108], [0.42, 0.158], [0.82, 0.166], [1.0, 0.142]],
    0.20, 16, 1.06, 0.86
  );
  const bodiceMesh = makePartMesh(bodiceGeo, LINA_MATS.bodiceRed, 'LINA_PRINCESS_BODICE', { partLayer: 'BODY' });
  bodiceMesh.position.set(0, -0.04, 0.012);
  bones.chest.add(bodiceMesh);

  for (const sgn of [-1, 1]) {
    const sweetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.122, 0.146),
      new THREE.Vector3(sgn * 0.068, 0.162, 0.136),
      new THREE.Vector3(sgn * 0.132, 0.142, 0.074),
      new THREE.Vector3(sgn * 0.134, 0.132, -0.056)
    ]);
    bones.chest.add(makePartMesh(new THREE.TubeGeometry(sweetCurve, 10, 0.013, 6, false), LINA_MATS.goldFiligree, `LINA_SWEETHEART_TRIM_${sgn < 0 ? 'R' : 'L'}`, { partLayer: 'BODY' }));
  }
  const bodiceGem = makePartMesh(new THREE.OctahedronGeometry(0.034, 0), LINA_MATS.rubyGem, 'LINA_BODICE_RUBY', { partLayer: 'BODY' });
  bodiceGem.position.set(0, 0.112, 0.150);
  bones.chest.add(bodiceGem);

  // BARE UPPER CHEST / DÉCOLLETAGE + VISIBLE COLLARBONES + BARE SHOULDERS (ZERO PAULDRONS!)
  const decolletageGeo = createUpwardLatheGeo(
    [[0.0, 0.140], [0.55, 0.122], [1.0, 0.068]],
    0.15, 14, 1.10, 0.78
  );
  const decolletage = makePartMesh(decolletageGeo, LINA_MATS.skin, 'LINA_BARE_DECOLLETAGE', { partLayer: 'BODY' });
  decolletage.position.set(0, 0.135, 0.008);
  bones.chest.add(decolletage);

  for (const [sgn, side, clav] of [[-1, 'R', bones.clavicle_R], [1, 'L', bones.clavicle_L]]) {
    const clavCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.022, 0.228, 0.088),
      new THREE.Vector3(sgn * 0.095, 0.236, 0.076),
      new THREE.Vector3(sgn * 0.168, 0.224, 0.028)
    ]);
    bones.chest.add(makePartMesh(new THREE.TubeGeometry(clavCurve, 8, 0.020, 6, false), LINA_MATS.skinBright, `LINA_COLLARBONE_${side}`, { partLayer: 'BODY' }));

    const shoulderGeo = new THREE.SphereGeometry(0.064, 10, 8);
    shoulderGeo.scale(1.14, 0.92, 0.96);
    const bareShoulder = makePartMesh(shoulderGeo, LINA_MATS.skin, `LINA_BARE_SHOULDER_${side}`, { partLayer: 'BODY' });
    bareShoulder.position.set(sgn * 0.165, 0.012, 0.004);
    clav.add(bareShoulder);
  }

  // ==========================================================================
  // 2. SLENDER NECK, RADIANT PRINCESS FACE (ZERO BEARD!), GOLDEN TIARA & LIVING FIRE HAIR
  // ==========================================================================
  const neckGeo = createUpwardLatheGeo([[0, 0.050], [0.55, 0.039], [1, 0.044]], 0.155, 10);
  bones.neck.add(makePartMesh(neckGeo, LINA_MATS.skin, 'LINA_NECK_BARE', { partLayer: 'BODY' }));

  const chokerGeo = new THREE.TorusGeometry(0.054, 0.010, 5, 12);
  chokerGeo.rotateX(Math.PI * 0.5);
  const choker = makePartMesh(chokerGeo, LINA_MATS.goldFiligree, 'LINA_PRINCESS_CHOKER', { partLayer: 'BODY' });
  choker.position.set(0, 0.026, 0.008);
  bones.neck.add(choker);

  const chokerGem = makePartMesh(new THREE.OctahedronGeometry(0.022, 0), LINA_MATS.rubyGem, 'LINA_CHOKER_PENDANT', { partLayer: 'BODY' });
  chokerGem.position.set(0, 0.012, 0.066);
  bones.neck.add(chokerGem);

  buildSculptedHeadParts(bones.head, LINA_MATS.skinBright, LINA_MATS.eyeGold, 'LINA', 0.80);

  // ROYAL GOLDEN PRINCESS TIARA / DIADEM
  const tiaraBand = makePartMesh(new THREE.TorusGeometry(0.118, 0.012, 6, 14), LINA_MATS.goldFiligree, 'LINA_PRINCESS_TIARA', { partLayer: 'HAIR' });
  tiaraBand.rotation.x = Math.PI * 0.54;
  tiaraBand.position.set(0, 0.184, 0.024);
  bones.head.add(tiaraBand);

  const tiaraSpire = makePartMesh(createExtrudedGeo([
    [-0.052, 0], [-0.024, 0.046], [0, 0.088], [0.024, 0.046], [0.052, 0], [0, -0.010]
  ], 0.014, 0.003), LINA_MATS.goldFiligree, 'LINA_TIARA_CREST', { partLayer: 'HAIR' });
  tiaraSpire.position.set(0, 0.194, 0.118);
  tiaraSpire.rotation.x = -0.18;
  bones.head.add(tiaraSpire);

  const tiaraRuby = makePartMesh(new THREE.OctahedronGeometry(0.020, 0), LINA_MATS.rubyGem, 'LINA_TIARA_GEM', { partLayer: 'HAIR' });
  tiaraRuby.position.set(0, 0.212, 0.130);
  bones.head.add(tiaraRuby);

  // HAIR 1: LINA_HAIR_CROWN (Silky fiery hair crown swept cleanly back from tiara)
  const crownGeo = new THREE.SphereGeometry(0.144, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
  crownGeo.scale(1.06, 0.98, 1.16);
  const crown = makePartMesh(crownGeo, LINA_MATS.hairMain, 'LINA_HAIR_CROWN', { partLayer: 'HAIR' });
  crown.position.set(0, 0.148, -0.028);
  bones.head.add(crown);

  // HAIR 2 & 3: LINA_HAIR_BANGS_R & LINA_HAIR_BANGS_L (Temple-swept wisps — ZERO flame beard!)
  const bangsRGeo = createCurvedPanelGeo(
    (v) => 0.072 + Math.sin(v * Math.PI) * 0.026 - v * 0.036,
    (v) => -0.018 - v * 0.115,
    (v) => -0.118 - v * 0.105,
    0.34, 6, 4, 0.028
  );
  const bangsR = makePartMesh(bangsRGeo, LINA_MATS.hairMain, 'LINA_HAIR_BANGS_R', { partLayer: 'HAIR' });
  bangsR.position.set(-0.012, 0.210, -0.008);
  bones.head.add(bangsR);

  const bangsLGeo = createCurvedPanelGeo(
    (v) => 0.072 + Math.sin(v * Math.PI) * 0.026 - v * 0.036,
    (v) => -0.018 - v * 0.115,
    (v) => 0.118 + v * 0.105,
    0.34, 6, 4, 0.028
  );
  const bangsL = makePartMesh(bangsLGeo, LINA_MATS.hairMain, 'LINA_HAIR_BANGS_L', { partLayer: 'HAIR' });
  bangsL.position.set(0.012, 0.210, -0.008);
  bones.head.add(bangsL);

  // 7 ORGANIC S-CURVED LIVING-FLAME HAIR TENDRILS (ZERO TRIANGLES! Curl silkily back in neutral -> surge UP like living fire in Super-Saiyan A07!)
  const hairFlameSpecs = [
    { name: 'hair_ssj_center', x:  0.00, y: 0.20, z: -0.07, len: 0.54, r: 0.056, ax: 0.08, az: 0.06, curls: 1.85, ph: 0.2,  id: 'LINA_HAIR_FLAME_CROWN_APEX' },
    { name: 'hair_ssj_L',      x:  0.08, y: 0.18, z: -0.06, len: 0.50, r: 0.048, ax: 0.11, az: 0.06, curls: 1.65, ph: 1.1,  id: 'LINA_HAIR_FLAME_PLUME_L' },
    { name: 'hair_ssj_R',      x: -0.08, y: 0.18, z: -0.06, len: 0.50, r: 0.048, ax: -0.11, az: 0.06, curls: 1.65, ph: 2.3, id: 'LINA_HAIR_FLAME_PLUME_R' },
    { name: 'hair_ssj_backL',  x:  0.11, y: 0.14, z: -0.10, len: 0.46, r: 0.044, ax: 0.13, az: 0.07, curls: 1.90, ph: 0.8,  id: 'LINA_HAIR_FLAME_WISPS_L' },
    { name: 'hair_ssj_backR',  x: -0.11, y: 0.14, z: -0.10, len: 0.46, r: 0.044, ax: -0.13, az: 0.07, curls: 1.90, ph: 3.1, id: 'LINA_HAIR_FLAME_WISPS_R' },
    { name: 'hair_ssj_outerL', x:  0.13, y: 0.11, z: -0.08, len: 0.40, r: 0.036, ax: 0.14, az: 0.05, curls: 2.10, ph: 1.9,  id: 'LINA_HAIR_FLAME_CURL_L' },
    { name: 'hair_ssj_outerR', x: -0.13, y: 0.11, z: -0.08, len: 0.40, r: 0.036, ax: -0.14, az: 0.05, curls: 2.10, ph: 4.2, id: 'LINA_HAIR_FLAME_CURL_R' }
  ];
  for (const s of hairFlameSpecs) {
    const hb = addBone(s.name, bones.head, s.x, s.y, s.z);
    hb.add(makePartMesh(createCurlingFlameStrandGeo(s.len, s.r, s.ax, s.az, s.curls, s.ph), LINA_MATS.livingFlame, s.id, { partLayer: 'HAIR' }));
  }

  // HAIR 4, 5, 6: LINA_HAIR_STREAM_ROOT, MID, TIP (Long blazing hair cascade dissolving into living fire wisps at the tips!)
  const hairRootGeo = createCurvedPanelGeo(
    (v) => 0.24 + v * 0.18,
    (v) => -0.04 - v * 0.18,
    (v) => -0.04 - v * 0.14,
    0.40, 6, 5, 0.068
  );
  bones.hair_root.add(makePartMesh(hairRootGeo, LINA_MATS.hairMain, 'LINA_HAIR_STREAM_ROOT', { partLayer: 'HAIR' }));

  const sideManeGeo = createCurvedPanelGeo(
    (v) => 0.15 + Math.sin(v * Math.PI) * 0.08 - v * 0.06,
    (v) => -0.03 - v * 0.14,
    (v) => -0.14 - v * 0.22,
    0.46, 6, 4, 0.050
  );
  bones.hair_root.add(makePartMesh(sideManeGeo, LINA_MATS.livingFlame, 'LINA_HAIR_STREAM_ROOT', { partLayer: 'HAIR' }));

  const hairMidGeo = createCurvedPanelGeo(
    (v) => 0.34 - v * 0.06,
    (v) => -0.05 - v * 0.22,
    (v) => -0.10 - v * 0.12,
    0.44, 6, 5, 0.062
  );
  bones.hair_mid.add(makePartMesh(hairMidGeo, LINA_MATS.hairDeep, 'LINA_HAIR_STREAM_MID', { partLayer: 'HAIR' }));

  // Dissolving wavy living-flame hair ends (scalloped fire-tip cascade!)
  const hairTipGeo = createRipplingFlameCurtainGeo(
    (v) => 0.30 * (1 - v * 0.72),
    (v) => -0.03 - v * 0.22,
    (v) => -0.12 - v * 0.10,
    0.44, 4.0, 0.10, 8, 6, 0.042
  );
  bones.hair_tip.add(makePartMesh(hairTipGeo, LINA_MATS.livingFlame, 'LINA_HAIR_STREAM_TIP', { partLayer: 'HAIR' }));

  // ==========================================================================
  // 3. SCULPTED 3D WINGS OF FLAME (Swept Demon-Wing Silhouette — Frost Method!)
  // ==========================================================================
  addBone('cloak_back', bones.chest, 0, 0.10, -0.10);
  addBone('cloak_L', bones.chest, 0.095, 0.06, -0.11);
  addBone('cloak_R', bones.chest, -0.095, 0.06, -0.11);
  addBone('wing_outer_L', bones.cloak_L, 0.42, 0.24, -0.08);
  addBone('wing_outer_R', bones.cloak_R, -0.42, 0.24, -0.08);

  const createFlameWingPlumeGeo = (len, width, sgn, curl = 0.08, thick = 0.022) => {
    // Organic swept flame plume (tapered tip with sinuous fire-tongue silhouette, NOT stiff bat leather)
    const pts = [
      [0, 0],
      [sgn * width * 0.48, -len * 0.16],
      [sgn * width * 0.58, -len * 0.44],
      [sgn * (width * 0.36 + curl * 0.45), -len * 0.76],
      [sgn * curl, -len],
      [sgn * (-width * 0.26 + curl * 0.25), -len * 0.78],
      [sgn * -width * 0.46, -len * 0.46],
      [sgn * -width * 0.38, -len * 0.16]
    ];
    return createExtrudedGeo(pts, thick, 0.005);
  };

  for (const [rootBone, outerBone, sgn, side] of [
    [bones.cloak_L, bones.wing_outer_L, 1, 'L'],
    [bones.cloak_R, bones.wing_outer_R, -1, 'R']
  ]) {
    // A) Swept Molten-Gold & Flame Demon-Wing Leading Spine arching up & out from shoulder blades
    const innerArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(sgn * 0.16, 0.14, -0.04),
      new THREE.Vector3(sgn * 0.31, 0.24, -0.06),
      new THREE.Vector3(sgn * 0.42, 0.24, -0.08)
    ]);
    rootBone.add(makePartMesh(new THREE.TubeGeometry(innerArchCurve, 12, 0.030, 6, false), LINA_MATS.wingFlameCore, `LINA_FLAME_WING_ARCH_${side}`, { partLayer: 'BODY' }));

    // Demon-wing apex Flame Horn Spur rising sharply above the elbow crest
    const hornBone = addBone(`wing_horn_${side}`, rootBone, sgn * 0.40, 0.24, -0.07);
    const hornMesh = makePartMesh(
      createCurlingFlameStrandGeo(0.32, 0.052, sgn * 0.05, -0.04, 1.3, sgn > 0 ? 0.5 : 2.1, 10, 6),
      LINA_MATS.wingFlameCore,
      `LINA_FLAME_WING_HORN_${side}`,
      { partLayer: 'BODY' }
    );
    hornMesh.rotation.z = -sgn * 0.26;
    hornBone.add(hornMesh);

    // Outer swept flame-wing tip arch curving smoothly outward to sharp pinion tips
    const outerArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(sgn * 0.18, 0.13, -0.04),
      new THREE.Vector3(sgn * 0.36, 0.15, -0.07),
      new THREE.Vector3(sgn * 0.52, 0.02, -0.10)
    ]);
    outerBone.add(makePartMesh(new THREE.TubeGeometry(outerArchCurve, 10, 0.026, 6, false), LINA_MATS.wingFlameCore, `LINA_FLAME_WING_TIPARCH_${side}`, { partLayer: 'BODY' }));

    // B) Inner Rippling Living-Flame Wing Web (scalloped fiery tongue hem instead of flat leather!)
    const innerWebGeo = createRipplingFlameCurtainGeo(
      (v) => 0.36 + v * 0.15,
      (v) => -0.02 - v * 0.06,
      (v) => sgn * (0.20 + v * 0.05),
      0.58, 3.5, 0.12, 9, 7, -0.045
    );
    const innerWeb = makePartMesh(innerWebGeo, LINA_MATS.wingFlameBright, `LINA_FLAME_WING_WEB_${side}`, { partLayer: 'BODY' });
    innerWeb.position.set(0, 0.14, -0.04);
    innerWeb.rotation.z = sgn * 0.14;
    rootBone.add(innerWeb);

    // C) 5 Inner Secondary Flame Plumes framing demon-wing rib scallops
    const secFlameSpecs = [
      { x: 0.09, y: 0.06, z: -0.03, len: 0.50, w: 0.132, rz: 0.18, mat: LINA_MATS.wingFlameCore },
      { x: 0.17, y: 0.13, z: -0.04, len: 0.60, w: 0.142, rz: 0.28, mat: LINA_MATS.wingFlameBright },
      { x: 0.25, y: 0.19, z: -0.05, len: 0.68, w: 0.146, rz: 0.38, mat: LINA_MATS.wingFlameCore },
      { x: 0.33, y: 0.23, z: -0.06, len: 0.74, w: 0.142, rz: 0.48, mat: LINA_MATS.wingFlameBright },
      { x: 0.41, y: 0.24, z: -0.07, len: 0.78, w: 0.136, rz: 0.58, mat: LINA_MATS.wingFlameCore }
    ];
    secFlameSpecs.forEach((fSpec, idx) => {
      const fm = makePartMesh(createFlameWingPlumeGeo(fSpec.len, fSpec.w, sgn, 0.07, 0.022), fSpec.mat, `LINA_FLAME_WING_SEC_${side}_${idx}`, { partLayer: 'BODY' });
      fm.position.set(sgn * fSpec.x, fSpec.y, fSpec.z);
      fm.rotation.set(0.06, -sgn * 0.08, sgn * fSpec.rz);
      rootBone.add(fm);
    });

    // D) 4 Upper Blazing Crest Tongues curling along upper demon-wing ridge
    for (let c = 0; c < 4; c++) {
      const u = (c + 0.35) / 4;
      const cm = makePartMesh(createFlameWingPlumeGeo(0.30 + u * 0.16, 0.112, sgn, 0.05, 0.020), c % 2 === 0 ? LINA_MATS.wingFlameCore : LINA_MATS.wingFlameBright, `LINA_FLAME_WING_COVERT_${side}_${c}`, { partLayer: 'BODY' });
      cm.position.set(sgn * (0.10 + u * 0.31), 0.10 + u * 0.15, -0.02 - u * 0.04);
      cm.rotation.set(0.05, -sgn * 0.06, sgn * (0.44 + u * 0.34));
      rootBone.add(cm);
    }

    // E) 6 Sweeping Primary Outer Demon-Wing Flame Pinions (flare wide on wing_outer_L/R!)
    const primFlameSpecs = [
      { x: 0.06, y: 0.05, z: -0.02, len: 0.80, w: 0.140, rz: 0.68, mat: LINA_MATS.wingFlameCore },
      { x: 0.15, y: 0.10, z: -0.04, len: 0.86, w: 0.144, rz: 0.82, mat: LINA_MATS.wingFlameBright },
      { x: 0.25, y: 0.13, z: -0.06, len: 0.88, w: 0.140, rz: 0.98, mat: LINA_MATS.wingFlameCore },
      { x: 0.34, y: 0.13, z: -0.08, len: 0.80, w: 0.130, rz: 1.15, mat: LINA_MATS.wingFlameBright },
      { x: 0.43, y: 0.09, z: -0.09, len: 0.66, w: 0.116, rz: 1.34, mat: LINA_MATS.wingFlameCore },
      { x: 0.48, y: 0.03, z: -0.10, len: 0.50, w: 0.102, rz: 1.50, mat: LINA_MATS.wingFlameBright }
    ];
    primFlameSpecs.forEach((pSpec, idx) => {
      const pm = makePartMesh(createFlameWingPlumeGeo(pSpec.len, pSpec.w, sgn, 0.09, 0.022), pSpec.mat, `LINA_FLAME_WING_PRIM_${side}_${idx}`, { partLayer: 'BODY' });
      pm.position.set(sgn * pSpec.x, pSpec.y, pSpec.z);
      pm.rotation.set(0.08, -sgn * 0.10, sgn * pSpec.rz);
      outerBone.add(pm);
    });
  }

  // ==========================================================================
  // 4. GRACEFUL SLENDER ARMS, SCULPTED GOLD BRACERS & SLENDER ROYAL SOLAR BLADE
  // ==========================================================================
  const upperArmProfile = [[0, 0.043], [0.45, 0.036], [1, 0.031]];
  const forearmProfile = [[0, 0.033], [0.50, 0.036], [1, 0.026]];
  const handRGeo = new THREE.SphereGeometry(0.036, 10, 8);
  handRGeo.scale(0.84, 1.16, 0.72);
  const handLGeo = handRGeo.clone();
  bones.upper_arm_R.add(makePartMesh(createTaperedLimbGeo(upperArmProfile, 0.35, 10, 1.0, 1.04), LINA_MATS.skin, 'LINA_ARM_UPPER_R', { partLayer: 'BODY' }));
  bones.forearm_R.add(makePartMesh(createTaperedLimbGeo(forearmProfile, 0.33, 10, 1.04, 1.04), LINA_MATS.goldFiligree, 'LINA_GAUNTLET_R', { partLayer: 'BODY' }));
  bones.hand_R.add(makePartMesh(handRGeo, LINA_MATS.skinBright, 'LINA_HAND_R', { partLayer: 'BODY' }));

  bones.upper_arm_L.add(makePartMesh(createTaperedLimbGeo(upperArmProfile, 0.35, 10, 1.0, 1.04), LINA_MATS.skin, 'LINA_ARM_UPPER_L', { partLayer: 'BODY' }));
  bones.forearm_L.add(makePartMesh(createTaperedLimbGeo(forearmProfile, 0.33, 10, 1.04, 1.04), LINA_MATS.goldFiligree, 'LINA_GAUNTLET_L', { partLayer: 'BODY' }));
  bones.hand_L.add(makePartMesh(handLGeo, LINA_MATS.skinBright, 'LINA_HAND_L', { partLayer: 'BODY' }));

  // SLENDER, COOLER, DEADLIER ROYAL SOLAR BLADE
  const hiltGeo = new THREE.CylinderGeometry(0.015, 0.018, 0.28, 8);
  const hilt = makePartMesh(hiltGeo, LINA_MATS.armorBronze, 'LINA_SWORD_HILT', { partLayer: 'SWORD' });
  hilt.position.set(0, -0.02, 0);
  bones.weapon_R.add(hilt);

  const pommel = makePartMesh(new THREE.OctahedronGeometry(0.032, 0), LINA_MATS.rubyGem, 'LINA_SWORD_POMMEL', { partLayer: 'SWORD' });
  pommel.position.set(0, -0.17, 0);
  bones.weapon_R.add(pommel);

  const guardGeo = createExtrudedGeo([
    [-0.195, 0.115], [-0.115, 0.042], [-0.045, 0.072], [0, 0.108],
    [0.045, 0.072], [0.115, 0.042], [0.195, 0.115],
    [0.135, 0.008], [0.055, -0.024], [0, -0.032], [-0.055, -0.024], [-0.135, 0.008]
  ], 0.026, 0.006);
  const guard = makePartMesh(guardGeo, LINA_MATS.goldFiligree, 'LINA_SWORD_GUARD', { partLayer: 'SWORD' });
  guard.position.set(0, 0.125, 0);
  bones.weapon_R.add(guard);

  const guardRuby = makePartMesh(new THREE.OctahedronGeometry(0.028, 0), LINA_MATS.rubyGem, 'LINA_SWORD_GUARD_GEM', { partLayer: 'SWORD' });
  guardRuby.position.set(0, 0.152, 0.016);
  bones.weapon_R.add(guardRuby);

  const bladeGeo = createExtrudedGeo([
    [-0.038, 0.15], [0.038, 0.15],
    [0.056, 0.28], [0.040, 0.36],
    [0.052, 0.50], [0.042, 0.88], [0.026, 1.24], [0.0, 1.48],
    [-0.026, 1.24], [-0.042, 0.88], [-0.052, 0.50],
    [-0.040, 0.36], [-0.056, 0.28]
  ], 0.020, 0.005);
  bones.weapon_R.add(makePartMesh(bladeGeo, LINA_MATS.bladeSteel, 'LINA_SWORD_BLADE', { partLayer: 'SWORD' }));

  const edgeGeo = createExtrudedGeo([
    [-0.022, 0.20], [0.022, 0.20], [0.026, 0.92], [0.0, 1.38], [-0.026, 0.92]
  ], 0.028, 0.003);
  bones.weapon_R.add(makePartMesh(edgeGeo, LINA_MATS.bladeEdgeRed, 'LINA_SWORD_FLAME_FULLER', { partLayer: 'SWORD' }));

  const coreGeo = createExtrudedGeo([
    [-0.011, 0.22], [0.011, 0.22], [0.013, 1.02], [0.0, 1.40], [-0.013, 1.02]
  ], 0.034, 0.002);
  bones.weapon_R.add(makePartMesh(coreGeo, LINA_MATS.bladeCore, 'LINA_SWORD_CORE', { partLayer: 'SWORD' }));

  // ==========================================================================
  // 5. REGAL FLARED BATTLE DRESS SKIRT (Curved Layered Flounces & Flame-Gold Hem!)
  // ==========================================================================
  const frontFlapGeo = createCurvedPanelGeo(
    (v) => 0.145 * (1 - v * 0.65),
    (v) => 0.042 + v * 0.072,
    () => 0,
    0.56, 8, 5, 0.032
  );
  bones.skirt_front.add(makePartMesh(frontFlapGeo, LINA_MATS.bodiceRed, 'LINA_DRESS_HEM', { partLayer: 'DRESS_LEGS' }));

  const peplumRGeo = createCurvedPanelGeo(
    (v) => 0.14 + v * 0.14,
    (v) => 0.02 - v * 0.06,
    (v) => -0.05 - v * 0.12,
    0.34, 7, 5, 0.048
  );
  bones.skirt_R.add(makePartMesh(peplumRGeo, LINA_MATS.goldFiligree, 'LINA_PEPLUM_R', { partLayer: 'DRESS_LEGS' }));

  const peplumLGeo = createCurvedPanelGeo(
    (v) => 0.14 + v * 0.14,
    (v) => 0.02 - v * 0.06,
    (v) => 0.05 + v * 0.12,
    0.34, 7, 5, 0.048
  );
  bones.skirt_L.add(makePartMesh(peplumLGeo, LINA_MATS.goldFiligree, 'LINA_PEPLUM_L', { partLayer: 'DRESS_LEGS' }));

  const skirtBackGeo = createRipplingFlameCurtainGeo(
    (v) => 0.28 + v * 0.42,
    (v) => -0.02 - v * 0.34,
    () => 0,
    1.04, 4.0, 0.055, 10, 8, -0.088
  );
  bones.skirt_back.add(makePartMesh(skirtBackGeo, LINA_MATS.dressCrimson, 'LINA_DRESS_REAR', { partLayer: 'DRESS_LEGS' }));

  const skirtBackLineGeo = createCurvedPanelGeo(
    (v) => 0.24 + v * 0.36,
    (v) => 0.008 - v * 0.29,
    () => 0,
    0.98, 8, 6, -0.068
  );
  bones.skirt_back.add(makePartMesh(skirtBackLineGeo, LINA_MATS.dressLining, 'LINA_DRESS_LINING_REAR', { partLayer: 'DRESS_LEGS' }));

  // Fuller curved flared side battle skirt panels framing her legs cleanly without stiff blocks!
  const skirtSideRGeo = createRipplingFlameCurtainGeo(
    (v) => 0.20 + v * 0.24,
    (v) => -0.02 - v * 0.18,
    (v) => -0.05 - v * 0.21,
    0.96, 3.0, 0.048, 9, 6, 0.058
  );
  bones.skirt_R.add(makePartMesh(skirtSideRGeo, LINA_MATS.dressCrimson, 'LINA_DRESS_RIGHT', { partLayer: 'DRESS_LEGS' }));

  const skirtSideLGeo = createRipplingFlameCurtainGeo(
    (v) => 0.20 + v * 0.24,
    (v) => -0.02 - v * 0.18,
    (v) => 0.05 + v * 0.21,
    0.96, 3.0, 0.048, 9, 6, 0.058
  );
  bones.skirt_L.add(makePartMesh(skirtSideLGeo, LINA_MATS.dressCrimson, 'LINA_DRESS_LEFT', { partLayer: 'DRESS_LEGS' }));

  // Slender sculpted bare legs, bare feet with delicate gold anklets & vertical Nezha Wind-Fire Wheels (wing_flame ASCII!)
  const thighProfile = [[0, 0.066], [0.46, 0.053], [1, 0.040]];
  const calfProfile = [[0, 0.041], [0.32, 0.046], [0.76, 0.031], [1, 0.026]];
  for (const [sgn, side, thigh, calf, foot] of [
    [-1, 'R', bones.thigh_R, bones.calf_R, bones.foot_R],
    [1, 'L', bones.thigh_L, bones.calf_L, bones.foot_L]
  ]) {
    thigh.add(makePartMesh(createTaperedLimbGeo(thighProfile, 0.565, 12, 1.0, 1.05), LINA_MATS.skin, `LINA_THIGH_${side}`, { partLayer: 'DRESS_LEGS' }));
    calf.add(makePartMesh(createTaperedLimbGeo(calfProfile, 0.555, 12, 1.0, 1.04), LINA_MATS.skin, `LINA_CALF_${side}`, { partLayer: 'DRESS_LEGS' }));

    // Delicate gold filigree ankle ring + outer ruby charm
    const ankletGeo = new THREE.TorusGeometry(0.032, 0.008, 8, 16);
    ankletGeo.rotateX(Math.PI * 0.5);
    const anklet = makePartMesh(ankletGeo, LINA_MATS.goldFiligree, `LINA_ANKLET_${side}`, { partLayer: 'DRESS_LEGS' });
    anklet.position.set(0, 0.024, 0);
    foot.add(anklet);

    const ankletGem = makePartMesh(new THREE.OctahedronGeometry(0.012, 0), LINA_MATS.rubyGem, `LINA_ANKLET_GEM_${side}`, { partLayer: 'DRESS_LEGS' });
    ankletGem.position.set(sgn * 0.034, 0.024, 0.004);
    foot.add(ankletGem);

    // Sculpted graceful bare arched foot & soft forefoot toes (NO shoes or boots!)
    const footGeo = createExtrudedGeo([
      [-0.029, -0.036], [0.029, -0.036], [0.033, 0.024], [0.036, 0.086],
      [0.022, 0.120], [-0.022, 0.120], [-0.036, 0.086], [-0.033, 0.024]
    ], 0.026, 0.007);
    footGeo.rotateX(Math.PI * 0.5);
    const bareFoot = makePartMesh(footGeo, LINA_MATS.skin, `LINA_FOOT_${side}`, { partLayer: 'DRESS_LEGS' });
    bareFoot.position.set(0, -0.015, 0.012);
    foot.add(bareFoot);

    const toeGeo = new THREE.SphereGeometry(0.026, 8, 6);
    toeGeo.scale(1.18, 0.52, 0.90);
    const toes = makePartMesh(toeGeo, LINA_MATS.skinBright, `LINA_TOES_${side}`, { partLayer: 'DRESS_LEGS' });
    toes.position.set(0, -0.020, 0.120);
    foot.add(toes);

    // Vertical Nezha Wind-Fire Wheel directly UNDERNEATH each bare sole/arch in a slightly toed-out V-stance!
    const wheelMount = addBone(`wheel_mount_${side}`, foot, sgn * 0.008, -0.170, 0.036);
    wheelMount.rotation.y = sgn * 0.16;
    const wheelSpin = addBone(`wheel_${side}`, wheelMount, 0, 0, 0);

    const hubGeo = new THREE.CylinderGeometry(0.030, 0.030, 0.038, 8);
    hubGeo.rotateZ(Math.PI * 0.5);
    wheelSpin.add(makePartMesh(hubGeo, LINA_MATS.goldFiligree, `LINA_FLAME_WHEEL_HUB_${side}`, { partLayer: 'DRESS_LEGS' }));

    const hubCoreGeo = new THREE.OctahedronGeometry(0.024, 0);
    hubCoreGeo.scale(0.76, 1.0, 1.0);
    wheelSpin.add(makePartMesh(hubCoreGeo, LINA_MATS.wingFlameCore, `LINA_FLAME_WHEEL_CORE_${side}`, { partLayer: 'DRESS_LEGS' }));

    const innerRingGeo = new THREE.TorusGeometry(0.112, 0.011, 6, 18);
    innerRingGeo.rotateY(Math.PI * 0.5);
    wheelSpin.add(makePartMesh(innerRingGeo, LINA_MATS.goldFiligree, `LINA_FLAME_WHEEL_RING_${side}`, { partLayer: 'DRESS_LEGS' }));

    for (let si = 0; si < 6; si++) {
      const a = (si / 6) * Math.PI * 2;
      const spoke = makePartMesh(new THREE.BoxGeometry(0.010, 0.096, 0.013), LINA_MATS.goldFiligree, `LINA_FLAME_WHEEL_SPOKE_${side}_${si}`, { partLayer: 'DRESS_LEGS' });
      spoke.position.set(0, Math.cos(a) * 0.068, Math.sin(a) * 0.068);
      spoke.rotation.x = a;
      wheelSpin.add(spoke);
    }

    const flameRimGeo = new THREE.TorusGeometry(0.132, 0.023, 8, 22);
    flameRimGeo.rotateY(Math.PI * 0.5);
    wheelSpin.add(makePartMesh(flameRimGeo, LINA_MATS.wingFlameCore, `LINA_FLAME_WHEEL_RIM_${side}`, { partLayer: 'DRESS_LEGS' }));

    for (let fi = 0; fi < 8; fi++) {
      const a = (fi / 8) * Math.PI * 2;
      const petalPivot = new THREE.Group();
      petalPivot.rotation.x = a;
      const petalMat = fi % 2 === 0 ? LINA_MATS.wingFlameCore : LINA_MATS.wingFlameBright;
      const petalGeo = createCurlingFlameStrandGeo(0.095, 0.022, 0.016, 0.012, 1.35, fi * 0.8 + (sgn < 0 ? 0 : 1.1), 7, 5);
      const petal = makePartMesh(petalGeo, petalMat, `LINA_FLAME_WHEEL_FLARE_${side}_${fi}`, { partLayer: 'DRESS_LEGS' });
      petal.position.set(0, 0.132, 0);
      petal.rotation.set(-1.12, 0, 0);
      petalPivot.add(petal);
      wheelSpin.add(petalPivot);
    }
  }

  // (Helical 3D LINA_FIRE_RIBBON_0/1 intentionally removed — ONLY the two living canvas Fire Dragons circle Lina!)

  // ==========================================================================
  // 7. NAMED 3D SOCKETS
  // ==========================================================================
  addSocket('SWORD_TIP', bones.weapon_R, 0, 1.44, 0);
  addSocket('SWORD_GUARD', bones.weapon_R, 0, 0.13, 0);
  addSocket('LEFT_HAND_ORB', bones.hand_L, 0, -0.04, 0.11);

  // ==========================================================================
  // 8. GRACEFUL PRINCESS FIRE MAIDEN NEUTRAL COMBAT POISE
  // ==========================================================================
  bones.pelvis.rotation.y = 0.16;
  bones.chest.rotation.y = -0.08;
  bones.head.rotation.y = -0.08;

  bones.upper_arm_R.rotation.set(-0.14, 0.12, -0.34);
  bones.forearm_R.rotation.set(-0.22, 0.0, 0.06);
  bones.weapon_R.rotation.set(2.52, 0.10, 0.40);

  bones.upper_arm_L.rotation.set(-0.68, -0.16, 1.04);
  bones.forearm_L.rotation.set(-0.84, 0.0, 0.10);

  bones.thigh_R.rotation.set(-0.16, 0, -0.07);
  bones.calf_R.rotation.set(0.14, 0, 0);
  bones.thigh_L.rotation.set(0.16, 0, 0.09);
  bones.calf_L.rotation.set(0.18, 0, 0);

  // Flowing silky living-flame hair rest pose: curling tendrils sweep softly back along her cascading mane (0/8 clipping!)
  bones.hair_root.rotation.set(0.14, -0.10, -0.12);
  bones.hair_mid.rotation.set(0.10, -0.08, -0.08);
  bones.hair_tip.rotation.set(0.14, 0.0, -0.06);

  bones.hair_ssj_center.rotation.set(-1.55, 0.0, 0.0);
  bones.hair_ssj_center.scale.set(0.70, 0.42, 0.70);
  bones.hair_ssj_L.rotation.set(-1.48, -0.22, -0.42);
  bones.hair_ssj_L.scale.set(0.72, 0.44, 0.72);
  bones.hair_ssj_R.rotation.set(-1.48, 0.22, 0.42);
  bones.hair_ssj_R.scale.set(0.72, 0.44, 0.72);
  bones.hair_ssj_backL.rotation.set(-1.72, -0.26, -0.58);
  bones.hair_ssj_backL.scale.set(0.70, 0.44, 0.70);
  bones.hair_ssj_backR.rotation.set(-1.72, 0.26, 0.58);
  bones.hair_ssj_backR.scale.set(0.70, 0.44, 0.70);
  bones.hair_ssj_outerL.rotation.set(-1.62, -0.30, -0.72);
  bones.hair_ssj_outerL.scale.set(0.68, 0.42, 0.68);
  bones.hair_ssj_outerR.rotation.set(-1.62, 0.30, 0.72);
  bones.hair_ssj_outerR.scale.set(0.68, 0.42, 0.68);

  // Sculpted Fiery Angel Wings poised gracefully back & wide (matching Frost's majestic winged poise!)
  bones.cloak_back.rotation.set(0.06, 0, 0);
  bones.cloak_L.rotation.set(0.05, -0.20, 0.08);
  bones.cloak_R.rotation.set(0.05, 0.20, -0.08);
  if (bones.wing_outer_L) bones.wing_outer_L.rotation.set(0.04, -0.14, 0.06);
  if (bones.wing_outer_R) bones.wing_outer_R.rotation.set(0.04, 0.14, -0.06);
  bones.skirt_back.rotation.set(0.12, 0, 0);
  bones.skirt_R.rotation.set(0.06, 0, -0.08);
  bones.skirt_L.rotation.set(0.06, 0, 0.08);

  captureRestPose(rig);
  return rig;
}

/**
 * Animates Lina's organic curling living flames (hair tendrils, cloak ribbons, skirt wisps)
 * with continuous staggered wave-flicker motion every single frame — plus full Super-Saiyan hair rise in A07!
 */
function applyLinaFlameHairAndCloak(rig, {
  superSaiyan = 0,
  hairBurst = 0,
  cloakFlare = 0,
  cloakWingSpread = 0,
  cloakSweep = 0,
  wingDihedral = 0,
  wingSweep = 0,
  wingPitch = 0,
  outerSnap = 0,
  wingAsym = 0,
  wheelSpin = 0,
  wheelFlare = 0,
  fi = 0
} = {}) {
  const b = rig.bones;
  const r = rig.rest;
  const ssj = Math.max(0, Math.min(1.2, Number(superSaiyan) || 0));
  const fBurst = Number(hairBurst) || 0;
  const cFlare = Number(cloakFlare) || 0;
  const cSpread = Number(cloakWingSpread) || 0;
  const cSweep = Number(cloakSweep) || 0;
  const wDihedral = Number(wingDihedral) || 0;
  const wSweep = Number(wingSweep) || 0;
  const wPitch = Number(wingPitch) || 0;
  const oSnap = Number(outerSnap) || 0;
  const wAsym = Number(wingAsym) || 0;
  const wSpin = Number(wheelSpin) || 0;
  const wFlare = Number(wheelFlare) || 0;
  const fTick = Number(fi) || 0;

  // 1. 7 Curling Living-Flame Hair Tendrils: dance organically every frame -> erupt UPWARD like roaring fire in A07 OHK!
  const tendrilDrivers = [
    ['hair_ssj_center', 0,  1.62, 0.00, 1.18, 0.0],
    ['hair_ssj_L',      1,  1.52, 0.24, 1.10, 1.2],
    ['hair_ssj_R',     -1,  1.52, 0.24, 1.10, 2.5],
    ['hair_ssj_backL',  1,  1.66, 0.18, 1.04, 0.7],
    ['hair_ssj_backR', -1,  1.66, 0.18, 1.04, 3.3],
    ['hair_ssj_outerL', 1,  1.54, 0.12, 0.96, 1.9],
    ['hair_ssj_outerR',-1,  1.54, 0.12, 0.96, 4.1]
  ];
  for (const [key, sgn, pitchUp, spreadZ, growY, ph] of tendrilDrivers) {
    if (!b[key] || !r[key]) continue;
    const sway = Math.sin(fTick * 1.55 + ph);
    const twist = Math.cos(fTick * 1.30 + ph * 1.3);
    b[key].rotation.x = r[key].rot.x + ssj * pitchUp + fBurst * 0.42 + sway * (0.12 + ssj * 0.14);
    b[key].rotation.y = r[key].rot.y + twist * (0.28 + ssj * 0.35);
    b[key].rotation.z = r[key].rot.z + sgn * (ssj * spreadZ - fBurst * 0.08) + sway * 0.10;
    const scY = r[key].scale.y + ssj * growY + fBurst * 0.28 + sway * 0.08;
    const scW = r[key].scale.x + ssj * 0.38 + fBurst * 0.12;
    b[key].scale.set(Math.max(0.15, scW), Math.max(0.25, scY), Math.max(0.15, scW));
  }

  // Lift her cascading flame mane upward during full Super-Saiyan OHK!
  if (ssj > 0.02 && b.hair_root) {
    b.hair_root.rotation.x += ssj * 1.34 + Math.sin(fTick * 1.4) * 0.12 * ssj;
    if (b.hair_mid) b.hair_mid.rotation.x += ssj * 0.68;
    if (b.hair_tip) b.hair_tip.rotation.x += ssj * 0.52;
  }

  // 2. Individualized Sculpted Wings of Flame (A01..A07 responsive dihedral, sweep, pitch, outer-pinion snap & asymmetry!)
  const wingPulse = Math.sin(fTick * 1.15);
  for (const [key, outerKey, sgn, ph] of [['cloak_L', 'wing_outer_L', 1, 0.4], ['cloak_R', 'wing_outer_R', -1, 0.9]]) {
    if (!b[key] || !r[key]) continue;
    const flutter = Math.sin(fTick * 1.25 + ph);
    const tipFlutter = Math.sin(fTick * 1.45 + ph + 0.7);
    const flare = cFlare * 0.42 + cSpread * 0.65 + ssj * 0.48;
    const asymBias = sgn * wAsym;

    b[key].rotation.x = r[key].rot.x + wPitch + cSweep * 0.24 + flare * 0.14 + flutter * 0.05;
    b[key].rotation.y = r[key].rot.y - sgn * (flare * 0.34 + wSweep - cSweep * 0.28) + asymBias * 0.28 + sgn * wingPulse * 0.08;
    b[key].rotation.z = r[key].rot.z + sgn * (flare * 0.26 + wDihedral) + asymBias * 0.22 + sgn * flutter * 0.06;

    const wScX = Math.max(0.45, 1 + cSpread * 0.16 + ssj * 0.18 + asymBias * 0.08);
    const wScY = Math.max(0.45, 1 + cSpread * 0.15 + ssj * 0.18 + Math.max(-0.12, wDihedral * 0.16));
    b[key].scale.set(wScX, wScY, 1);

    if (b[outerKey] && r[outerKey]) {
      b[outerKey].rotation.x = r[outerKey].rot.x + wPitch * 0.45 + flare * 0.10 + tipFlutter * 0.06;
      b[outerKey].rotation.y = r[outerKey].rot.y - sgn * (flare * 0.26 + oSnap * 0.42 - cSweep * 0.20) + asymBias * 0.24 + sgn * tipFlutter * 0.10;
      b[outerKey].rotation.z = r[outerKey].rot.z + sgn * (flare * 0.22 + oSnap * 0.36 + wDihedral * 0.35) + sgn * tipFlutter * 0.08;
      const oScale = Math.max(0.55, 1 + Math.abs(oSnap) * 0.14 + ssj * 0.14);
      b[outerKey].scale.set(oScale, oScale, 1);
    }
  }

  // 3. Individual Curling Flame Wisps on Cloak & Skirt: dance & twist upward like real rising tongues of fire!
  const wispBones = [
    ['cloak_wisp_hi_L', 0.3], ['cloak_wisp_lo_L', 1.7],
    ['cloak_wisp_hi_R', 2.8], ['cloak_wisp_lo_R', 4.1],
    ['skirt_wisp_L', 1.1],    ['skirt_wisp_R', 3.4]
  ];
  for (const [wKey, ph] of wispBones) {
    if (!b[wKey] || !r[wKey]) continue;
    const dance = Math.sin(fTick * 1.85 + ph);
    const curl = Math.cos(fTick * 1.45 + ph * 1.2);
    b[wKey].rotation.x = r[wKey].rot.x + dance * 0.22 + wPitch * 0.18;
    b[wKey].rotation.y = r[wKey].rot.y + curl * 0.55;
    b[wKey].rotation.z = r[wKey].rot.z + dance * 0.18;
    const grow = 0.85 + cFlare * 0.35 + ssj * 0.45 + dance * 0.16;
    b[wKey].scale.set(0.95 + ssj * 0.25, Math.max(0.55, grow), 0.95 + ssj * 0.25);
  }

  // 4. Vertical Nezha Wind-Fire Wheels: smooth radial forward rotation + combat surge flare!
  for (const [wKey, sgn] of [['wheel_R', -1], ['wheel_L', 1]]) {
    if (!b[wKey] || !r[wKey]) continue;
    const shimmer = Math.sin(fTick * 1.7 + sgn * 0.8) * 0.04;
    b[wKey].rotation.x = r[wKey].rot.x + fTick * 0.42 + wSpin;
    const wSc = Math.max(0.86, 1.0 + wFlare * 0.14 + ssj * 0.18 + shimmer);
    b[wKey].scale.set(1.0 + wFlare * 0.08, wSc, wSc);
  }
}

/**
 * Individualized, stylized, Princess Fire Maiden 16-frame 3D XYZ attack poses (A01..A07).
 */
export function applyLinaAttackPose3D(rig, attackId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi)));
  let p = {};
  let flameFx = { fi: f };

  if (attackId === 'A01') {
    // A01 SOLAR GREATWAVE: Backward crescent arch during overhead sword heave -> snap-forward cleave wing whip!
    const load  = [0.0, 0.24, 0.52, 0.78, 0.96, 1.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.0][f];
    const mid   = [0.0, 0.00, 0.00, 0.00, 0.00, 0.00, 1.00, 0.14, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.0][f];
    const slash = [0.0, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.86, 1.00, 0.90, 0.70, 0.46, 0.24, 0.10, 0.03, 0.0][f];
    p = {
      lungeZ:       -load * 0.20 + mid * 0.18 + slash * 0.44,
      liftY:        -load * 0.10 + mid * 0.06 - slash * 0.20,
      pelvisYaw:    -load * 0.20 + slash * 0.18,
      spineYaw:     -load * 0.24 + slash * 0.22,
      spinePitch:   -load * 0.24 + mid * 0.12 + slash * 0.48,
      headPitch:    -load * 0.12 + slash * 0.10,
      armRFwd:      load * 2.15 + mid * 1.48 + slash * 0.44,
      armROut:      -load * 0.34 - mid * 0.38 - slash * 0.40,
      elbowRBend:   load * 0.42 + mid * 0.08,
      weaponRPitch: -load * 0.08 + mid * 0.20 + slash * 0.62,
      weaponRRoll:  -load * 0.52 - mid * 0.52 - slash * 0.54,
      armLFwd:      load * 0.44 - slash * 0.84,
      armLOut:      -load * 0.20 + slash * 0.36,
      elbowLBend:   load * 0.48,
      thighRFwd:    -load * 0.22 + slash * 0.64,
      kneeRBend:    load * 0.34 + slash * 0.68,
      thighLFwd:    load * 0.26 - slash * 0.48,
      kneeLBend:    load * 0.42 + slash * 0.40,
      hairFlow:     -load * 0.26 + mid * 0.36 + slash * 0.98,
      skirtFlare:   load * 0.20 + mid * 0.24 + slash * 0.48
    };
    flameFx = {
      superSaiyan: load * 0.28 + mid * 0.35,
      hairBurst: load * 0.45 + mid * 0.72 + slash * 0.55,
      cloakFlare: load * 0.30 + mid * 0.55 + slash * 0.88,
      cloakWingSpread: load * 0.28 + slash * 0.46,
      cloakSweep: slash * 0.92,
      wingDihedral: load * 0.42 - slash * 0.14,
      wingSweep: load * 0.38 - slash * 0.44,
      wingPitch: -load * 0.26 + slash * 0.34,
      outerSnap: load * 0.24 + mid * 0.48 + slash * 0.36,
      wingAsym: -load * 0.14 + slash * 0.18,
      wheelSpin: slash * 1.85 + mid * 0.75,
      wheelFlare: slash * 0.85,
      fi: f
    };
  } else if (attackId === 'A02') {
    // A02 RADIAL SUNBURST: Tight inward solar-cocoon wrap (F01..F06) -> explosive 180-deg horizontal wing snap!
    const coil  = [0.0, 0.35, 0.68, 0.92, 1.0, 1.0, 0.45, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0][f];
    const burst = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.25, 1.0, 0.96, 0.84, 0.68, 0.48, 0.28, 0.14, 0.04, 0.0][f];
    p = {
      liftY: -coil * 0.20 + burst * 0.16,
      spinePitch: coil * 0.34 - burst * 0.32,
      headPitch: coil * 0.22 - burst * 0.28,
      armRFwd: coil * 0.72 - burst * 0.26,
      armROut: -coil * 0.42 + burst * 1.24,
      elbowRBend: coil * 1.08,
      weaponRPitch: -coil * 1.15 - burst * 1.48,
      armLFwd: coil * 0.84 - burst * 0.24,
      armLOut: -coil * 0.48 + burst * 1.05,
      elbowLBend: coil * 1.08,
      thighRFwd: coil * 0.46,
      kneeRBend: coil * 0.76,
      thighLFwd: coil * 0.42,
      kneeLBend: coil * 0.72,
      skirtFlare: burst * 0.62,
      hairFlow: -coil * 0.20 + burst * 0.92
    };
    flameFx = {
      superSaiyan: burst * 0.56,
      hairBurst: coil * 0.25 + burst * 0.95,
      cloakFlare: -coil * 0.18 + burst * 0.98,
      cloakWingSpread: -coil * 0.26 + burst * 0.92,
      wingDihedral: -coil * 0.28 + burst * 0.16,
      wingSweep: -coil * 0.68 + burst * 0.52,
      wingPitch: coil * 0.18 - burst * 0.12,
      outerSnap: -coil * 0.45 + burst * 0.78,
      wheelSpin: burst * 1.9,
      wheelFlare: burst * 0.95,
      fi: f
    };
  } else if (attackId === 'A03') {
    // A03 MAGMA GEYSER LINE: Towering vertical spire lift on hoist -> plunging downward exhaust-vent flare on floor impale!
    const raise = [0.0, 0.30, 0.62, 0.88, 1.0, 1.0, 0.35, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0][f];
    const slam  = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.32, 1.0, 1.0, 0.94, 0.82, 0.64, 0.42, 0.22, 0.08, 0.0][f];
    p = {
      liftY: raise * 0.14 - slam * 0.28,
      lungeZ: -raise * 0.14 + slam * 0.38,
      spinePitch: -raise * 0.26 + slam * 0.62,
      headPitch: -raise * 0.20 + slam * 0.26,
      armRFwd: raise * 2.55 + slam * 0.58,
      armROut: -raise * 0.14 - slam * 0.22,
      elbowRBend: raise * 0.26,
      weaponRPitch: -raise * 2.45 + slam * 0.55,
      armLFwd: raise * 1.85 + slam * 0.46,
      armLOut: -raise * 0.42 - slam * 0.32,
      elbowLBend: raise * 0.32 + slam * 0.24,
      thighLFwd: slam * 0.58 + raise * 0.12,
      kneeLBend: slam * 0.74 + raise * 0.24,
      thighRFwd: -slam * 0.44,
      kneeRBend: slam * 0.58,
      hairFlow: raise * 0.38 + slam * 0.78
    };
    flameFx = {
      superSaiyan: raise * 0.34 + slam * 0.44,
      hairBurst: raise * 0.55 + slam * 0.85,
      cloakFlare: raise * 0.42 + slam * 0.95,
      cloakWingSpread: raise * 0.22 + slam * 0.68,
      cloakSweep: slam * 0.72,
      wingDihedral: raise * 0.68 - slam * 0.34,
      wingSweep: raise * 0.24 + slam * 0.46,
      wingPitch: -raise * 0.30 + slam * 0.48,
      outerSnap: raise * 0.38 + slam * 0.45,
      wheelSpin: raise * 0.65 + slam * 1.75,
      wheelFlare: slam * 0.9,
      fi: f
    };
  } else if (attackId === 'A04') {
    // A04 MAGMA METEOR SHOWER: Celestial sky-caller dihedral crown open upward -> abrupt forward-downward beckoning sweep!
    const call = [0.0, 0.35, 0.68, 0.92, 1.0, 1.0, 0.92, 0.60, 0.32, 0.22, 0.18, 0.14, 0.10, 0.06, 0.02, 0.0][f];
    const pull = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.18, 0.72, 0.98, 1.0, 0.88, 0.68, 0.44, 0.22, 0.08, 0.0][f];
    p = {
      liftY: call * 0.16 - pull * 0.06,
      lungeZ: pull * 0.16,
      spinePitch: -call * 0.24 + pull * 0.24,
      spineYaw: -call * 0.24 + pull * 0.22,
      headPitch: -call * 0.36 + pull * 0.14,
      armLFwd: call * 1.85 + pull * 0.55,
      armLOut: call * 0.22 - pull * 0.28,
      elbowLBend: pull * 0.42,
      armRFwd: -call * 0.18 + pull * 0.24,
      armROut: call * 0.32,
      weaponRPitch: -call * 0.35,
      hairFlow: call * 0.58 + pull * 0.32
    };
    flameFx = {
      superSaiyan: call * 0.58 + pull * 0.24,
      hairBurst: call * 0.88 + pull * 0.46,
      cloakFlare: call * 0.76 + pull * 0.45,
      cloakWingSpread: call * 0.62 + pull * 0.22,
      wingDihedral: call * 0.54 - pull * 0.22,
      wingSweep: -call * 0.16 + pull * 0.36,
      wingPitch: -call * 0.36 + pull * 0.30,
      outerSnap: call * 0.48 - pull * 0.18,
      wingAsym: call * 0.24 - pull * 0.20,
      wheelSpin: call * 1.2 + pull * 0.9,
      wheelFlare: call * 0.75,
      fi: f
    };
  } else if (attackId === 'A05') {
    // A05 LIGHT STRIKE ARRAY: Asymmetric arcane duelist counterbalance (left wing tucks back, right wing counter-flares wide) + snap-flare!
    const charge = [0.0, 0.32, 0.62, 0.86, 0.96, 1.0, 0.96, 0.84, 0.50, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0][f];
    const snap   = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.38, 1.0, 0.94, 0.78, 0.52, 0.28, 0.10, 0.0][f];
    p = {
      lungeZ: -charge * 0.10 + snap * 0.26,
      pelvisYaw: charge * 0.26 - snap * 0.38,
      spineYaw: charge * 0.34 - snap * 0.48,
      spinePitch: -charge * 0.10 + snap * 0.26,
      armLFwd: charge * 0.52 + snap * 1.12,
      armLOut: charge * 0.18 - snap * 0.68,
      elbowLBend: charge * 0.65,
      armRFwd: -charge * 0.24 - snap * 0.32,
      armROut: charge * 0.28 + snap * 0.36,
      weaponRPitch: -0.25,
      thighRFwd: snap * 0.38,
      kneeRBend: snap * 0.34,
      thighLFwd: -snap * 0.24,
      hairFlow: snap * 0.62
    };
    flameFx = {
      superSaiyan: charge * 0.26 + snap * 0.42,
      hairBurst: charge * 0.42 + snap * 0.82,
      cloakFlare: charge * 0.35 + snap * 0.86,
      cloakWingSpread: charge * 0.18 + snap * 0.64,
      cloakSweep: snap * 0.60,
      wingDihedral: charge * 0.16 + snap * 0.28,
      wingSweep: charge * 0.22 - snap * 0.18,
      wingPitch: snap * 0.22,
      outerSnap: charge * 0.18 + snap * 0.72,
      wingAsym: charge * 0.48 - snap * 0.32,
      wheelSpin: charge * 0.45 + snap * 2.1,
      wheelFlare: snap * 0.85,
      fi: f
    };
  } else if (attackId === 'A06') {
    // A06 DRAGON-BREATH CONVERGENCE / SUNLANCE: Sleek swept-back arrowhead tuck -> rigid locked cannon-stabilizer fin brace!
    const draw   = [0.0, 0.30, 0.58, 0.84, 0.96, 1.0, 0.72, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0][f];
    const thrust = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.22, 1.0, 0.98, 0.90, 0.72, 0.48, 0.28, 0.14, 0.04, 0.0][f];
    p = {
      lungeZ: -draw * 0.18 + thrust * 0.38,
      liftY: -thrust * 0.08,
      pelvisYaw: draw * 0.42 - thrust * 0.48,
      spineYaw: draw * 0.52 - thrust * 0.58,
      spinePitch: -draw * 0.12 + thrust * 0.34,
      armLFwd: -draw * 0.58 + thrust * 1.18,
      armLOut: draw * 0.35 - thrust * 0.76,
      elbowLBend: draw * 0.75,
      armRFwd: draw * 0.42 - thrust * 0.44,
      armROut: thrust * 0.42,
      weaponRPitch: draw * 0.28 - thrust * 0.35,
      thighLFwd: -draw * 0.20 + thrust * 0.48,
      kneeLBend: thrust * 0.44,
      thighRFwd: draw * 0.24 - thrust * 0.40,
      kneeRBend: draw * 0.28,
      hairFlow: thrust * 0.74
    };
    flameFx = {
      superSaiyan: draw * 0.20 + thrust * 0.36,
      hairBurst: draw * 0.35 + thrust * 0.85,
      cloakFlare: thrust * 0.92,
      cloakWingSpread: -draw * 0.12 + thrust * 0.76,
      cloakSweep: thrust * 0.95,
      wingDihedral: -draw * 0.16 + thrust * 0.10,
      wingSweep: draw * 0.58 + thrust * 0.36,
      wingPitch: -draw * 0.14 + thrust * 0.24,
      outerSnap: -draw * 0.24 + thrust * 0.68,
      wingAsym: draw * 0.22 - thrust * 0.18,
      wheelSpin: draw * 0.55 + thrust * 2.4,
      wheelFlare: thrust * 1.0,
      fi: f
    };
  } else {
    // A07 SOLAR SUPERNOVA OHK — FULL CRUCIFORM DEMON-PHOENIX ASCENSION & PEAK REBIRTH WINGSPAN!
    const ascend  = [0.0, 0.28, 0.56, 0.82, 0.96, 1.0, 1.0, 1.0, 0.92, 0.84, 0.45, 0.30, 0.20, 0.12, 0.05, 0.0][f];
    const rebirth = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.18, 0.94, 1.0, 0.90, 0.64, 0.30, 0.0][f];
    const ssjPeak = Math.min(1.15, ascend * 1.05 + rebirth * 0.92);
    p = {
      liftY: ascend * 0.26 + rebirth * 0.18,
      spinePitch: ascend * 0.08 - rebirth * 0.36,
      headPitch: -ascend * 0.18 - rebirth * 0.32,
      armRFwd: ascend * 0.78 - rebirth * 0.24,
      armROut: -ascend * 0.24 + rebirth * 1.32,
      elbowRBend: ascend * 0.72,
      weaponRPitch: -ascend * 1.25 - rebirth * 1.55,
      armLFwd: ascend * 0.56 - rebirth * 0.26,
      armLOut: -ascend * 0.56 + rebirth * 0.62,
      elbowLBend: ascend * 0.62,
      skirtFlare: ascend * 0.25 + rebirth * 0.68,
      hairFlow: ascend * 0.42 + rebirth * 0.92
    };
    flameFx = {
      superSaiyan: ssjPeak,
      hairBurst: ssjPeak,
      cloakFlare: ascend * 0.52 + rebirth * 1.05,
      cloakWingSpread: ascend * 0.58 + rebirth * 1.15,
      wingDihedral: ascend * 0.46 + rebirth * 0.54,
      wingSweep: -ascend * 0.18 + rebirth * 0.34,
      wingPitch: -ascend * 0.18 - rebirth * 0.24,
      outerSnap: ascend * 0.42 + rebirth * 0.92,
      wheelSpin: ascend * 1.4 + rebirth * 2.6,
      wheelFlare: ascend * 0.65 + rebirth * 1.1,
      fi: f
    };
  }

  applyAnatomicalPose(rig, p);
  applyLinaFlameHairAndCloak(rig, flameFx);
  assertRigFinite(rig, `Lina:${attackId}:F${f}`);
}

