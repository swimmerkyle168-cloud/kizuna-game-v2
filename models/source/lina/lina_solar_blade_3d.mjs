/**
 * KIZUNA BOSS #2: LINA REVERSE — THE PRINCESS FIRE MAIDEN (TRUE 3D XYZ V13 ORGANIC LIVING FLAMES RIG)
 *
 * Concept Authority: Roster_reference_sheet_c13de4ce.png (PYRE) + Fire Maiden Princess Direction
 * Canonical Right-Handed XYZ Model Space:
 *   +Y = Up (boots on ground plane y = 0.0, golden tiara/flame-hair apex at y = 2.06m)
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
  buildSculptedHeadParts
} from '../../../scripts/lib/kizuna_3d_skeletal_engine.mjs';

const LINA_MATS = {
  skin:          { baseHex: '#ffe0be', shadowHex: '#d88860', hiHex: '#fff9ec', bank: 'skin' },
  skinBright:    { baseHex: '#ffebd0', shadowHex: '#e09a72', hiHex: '#ffffff', bank: 'skin' },
  eyeGold:       { baseHex: '#fef08a', shadowHex: '#f59e0b', hiHex: '#ffffff', bank: 'glow', emissive: true },
  // Living fire hair: silky scarlet-orange waves dissolving into dancing S/~ flame tips!
  hairMain:      { baseHex: '#ff5420', shadowHex: '#b8181c', hiHex: '#ffb038', accentHex: '#fff49c', bank: 'hair', detailPattern: 'hair_waves' },
  hairDeep:      { baseHex: '#e4281c', shadowHex: '#8e1018', hiHex: '#ff802c', accentHex: '#ffde60', bank: 'hair', detailPattern: 'hair_waves' },
  livingFlame:   { baseHex: '#ff9624', shadowHex: '#dc2626', hiHex: '#fff9c0', accentHex: '#ffffff', bank: 'flame', detailPattern: 'living_flame', emissive: true },
  // Princess bodice & flame-embroidered crimson gown
  bodiceRed:     { baseHex: '#ea2e28', shadowHex: '#8e1218', hiHex: '#ff7a38', accentHex: '#ffe062', bank: 'armor', detailPattern: 'filigree' },
  armorBronze:   { baseHex: '#c8582c', shadowHex: '#742416', hiHex: '#ffaa48', accentHex: '#ffea78', bank: 'armor', detailPattern: 'filigree' },
  goldFiligree:  { baseHex: '#ffd048', shadowHex: '#c86a18', hiHex: '#fff9c0', bank: 'gold' },
  rubyGem:       { baseHex: '#ff3b5c', shadowHex: '#9f1239', hiHex: '#fff1f2', bank: 'glow', emissive: true },
  dressCrimson:  { baseHex: '#e42824', shadowHex: '#881018', hiHex: '#ff7232', accentHex: '#ffdc58', bank: 'cloth', detailPattern: 'skirt_flames' },
  dressLining:   { baseHex: '#ffaa28', shadowHex: '#cc4814', hiHex: '#fff6a4', bank: 'gold' },
  // Cloak of Living Flames: genuine wispy dancing fire (bank: 'flame', detailPattern: 'living_flame')!
  cloakFlameOut: { baseHex: '#ff521e', shadowHex: '#b41818', hiHex: '#ffa830', accentHex: '#fff398', bank: 'flame', detailPattern: 'living_flame', emissive: true },
  cloakFlameIn:  { baseHex: '#ffaa22', shadowHex: '#dc3814', hiHex: '#fff8b8', accentHex: '#ffffff', bank: 'flame', detailPattern: 'living_flame', emissive: true },
  bootLeather:   { baseHex: '#b84226', shadowHex: '#681c16', hiHex: '#ffa048', accentHex: '#ffe672', bank: 'armor', detailPattern: 'filigree' },
  // Slender deadly royal solar sword
  bladeSteel:    { baseHex: '#ffe49c', shadowHex: '#d46c26', hiHex: '#ffffff', accentHex: '#ffffff', bank: 'metal', detailPattern: 'blade_runes' },
  bladeEdgeRed:  { baseHex: '#ff5e24', shadowHex: '#b81d18', hiHex: '#ffe680', bank: 'glow', emissive: true },
  bladeCore:     { baseHex: '#fff6a6', shadowHex: '#f97316', hiHex: '#ffffff', bank: 'glow', emissive: true },
  fireRibbon:    { baseHex: '#ff8a24', shadowHex: '#dc2626', hiHex: '#fef08a', bank: 'flame', detailPattern: 'living_flame', emissive: true }
};

export const LINA_CAMERA_SPEC = {
  target: [-0.02, 1.15, 0.0],
  halfHeight: 1.24,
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
    pelvisY: 1.15,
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
  // 1. BARE-SHOULDERED PRINCESS BODICE, VISIBLE COLLARBONES & WASP CORSET
  // ==========================================================================
  const hipCorsetGeo = createUpwardLatheGeo(
    [[0.0, 0.136], [0.35, 0.128], [0.75, 0.110], [1.0, 0.100]],
    0.27, 14, 1.04, 0.78
  );
  const hipCorset = makePartMesh(hipCorsetGeo, LINA_MATS.bodiceRed, 'LINA_CORSET_WAIST', { partLayer: 'BODY' });
  hipCorset.position.set(0, -0.06, 0);
  bones.pelvis.add(hipCorset);

  const spineCorsetGeo = createUpwardLatheGeo(
    [[0.0, 0.114], [0.34, 0.094], [0.70, 0.118], [1.0, 0.144]],
    0.36, 14, 1.05, 0.80
  );
  const spineCorset = makePartMesh(spineCorsetGeo, LINA_MATS.bodiceRed, 'LINA_SPINE_CORSET', { partLayer: 'BODY' });
  spineCorset.position.set(0, -0.09, 0.005);
  bones.spine.add(spineCorset);

  for (const sgn of [-1, 1]) {
    const stay = makePartMesh(new THREE.CylinderGeometry(0.013, 0.015, 0.30, 6), LINA_MATS.goldFiligree, 'LINA_SPINE_FILIGREE', { partLayer: 'BODY' });
    stay.position.set(sgn * 0.052, 0.09, 0.096);
    stay.rotation.z = -sgn * 0.13;
    bones.spine.add(stay);
  }

  const beltGeo = new THREE.TorusGeometry(0.132, 0.022, 7, 16);
  beltGeo.rotateX(Math.PI * 0.5);
  beltGeo.scale(1.05, 1.0, 0.80);
  const belt = makePartMesh(beltGeo, LINA_MATS.goldFiligree, 'LINA_BELT_BUCKLE', { partLayer: 'BODY' });
  belt.position.set(0, 0.06, 0.008);
  bones.pelvis.add(belt);

  const buckleGem = makePartMesh(new THREE.OctahedronGeometry(0.042, 0), LINA_MATS.bladeCore, 'LINA_BELT_GEM', { partLayer: 'BODY' });
  buckleGem.position.set(0, 0.05, 0.116);
  bones.pelvis.add(buckleGem);

  // Sweetheart-neckline crimson princess bodice (bust line y = +0.16 -> bare upper chest & collarbones!)
  const bodiceGeo = createUpwardLatheGeo(
    [[0.0, 0.118], [0.42, 0.156], [0.82, 0.164], [1.0, 0.146]],
    0.20, 14, 1.05, 0.85
  );
  const bodiceMesh = makePartMesh(bodiceGeo, LINA_MATS.bodiceRed, 'LINA_PRINCESS_BODICE', { partLayer: 'BODY' });
  bodiceMesh.position.set(0, -0.04, 0.012);
  bones.chest.add(bodiceMesh);

  for (const sgn of [-1, 1]) {
    const sweetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.125, 0.144),
      new THREE.Vector3(sgn * 0.068, 0.162, 0.134),
      new THREE.Vector3(sgn * 0.132, 0.142, 0.072),
      new THREE.Vector3(sgn * 0.136, 0.132, -0.058)
    ]);
    bones.chest.add(makePartMesh(new THREE.TubeGeometry(sweetCurve, 10, 0.014, 5, false), LINA_MATS.goldFiligree, `LINA_SWEETHEART_TRIM_${sgn < 0 ? 'R' : 'L'}`, { partLayer: 'BODY' }));
  }
  const bodiceGem = makePartMesh(new THREE.OctahedronGeometry(0.036, 0), LINA_MATS.rubyGem, 'LINA_BODICE_RUBY', { partLayer: 'BODY' });
  bodiceGem.position.set(0, 0.112, 0.148);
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
  // 3. ORGANIC CLOAK OF LIVING FLAMES (Rippling fire curtains + S-curved rising flame wisps — ZERO TRIANGLES!)
  // ==========================================================================
  const cloak_back = addBone('cloak_back', bones.chest, 0, 0.13, -0.11);
  const cloakBackOuterGeo = createRipplingFlameCurtainGeo(
    (v) => 0.28 + v * 0.48,
    (v) => -0.04 - v * 0.44 - Math.sin(v * Math.PI) * 0.09,
    () => 0,
    1.18, 5.0, 0.16, 10, 8, -0.085
  );
  cloak_back.add(makePartMesh(cloakBackOuterGeo, LINA_MATS.cloakFlameOut, 'LINA_FLAME_CLOAK_OUTER', { partLayer: 'BODY' }));

  const cloakBackCoreGeo = createRipplingFlameCurtainGeo(
    (v) => 0.20 + v * 0.30,
    (v) => -0.01 - v * 0.36,
    () => 0,
    1.02, 4.0, 0.12, 9, 6, -0.056
  );
  cloak_back.add(makePartMesh(cloakBackCoreGeo, LINA_MATS.cloakFlameIn, 'LINA_FLAME_CLOAK_CORE', { partLayer: 'BODY' }));

  // Articulated Left & Right Living-Flame Mantle Curtains + sinuous upward-curling fire wisps along their billowing borders!
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const cWing = addBone(`cloak_${side}`, bones.chest, sgn * 0.14, 0.12, -0.10);
    const wingPanelGeo = createRipplingFlameCurtainGeo(
      (v) => 0.18 + v * 0.20,
      (v) => -0.03 - v * 0.28,
      (v) => sgn * (0.08 + v * 0.24),
      0.98, 3.5, 0.14, 9, 6, 0.042
    );
    cWing.add(makePartMesh(wingPanelGeo, LINA_MATS.cloakFlameOut, `LINA_FLAME_CLOAK_WING_${side}`, { partLayer: 'BODY' }));

    // Delicate curling S-curved flame tendrils licking smoothly upward along the flame cloak's edges!
    const wispHi = addBone(`cloak_wisp_hi_${side}`, cWing, sgn * 0.16, -0.34, -0.14);
    wispHi.add(makePartMesh(
      createCurlingFlameStrandGeo(0.46, 0.038, sgn * 0.09, 0.05, 2.0, sgn > 0 ? 0.5 : 2.6),
      LINA_MATS.livingFlame, `LINA_FLAME_CLOAK_WISP_HI_${side}`, { partLayer: 'BODY' }
    ));

    const wispLo = addBone(`cloak_wisp_lo_${side}`, cWing, sgn * 0.23, -0.82, -0.22);
    wispLo.add(makePartMesh(
      createCurlingFlameStrandGeo(0.50, 0.040, sgn * 0.11, 0.06, 2.1, sgn > 0 ? 1.8 : 3.9),
      LINA_MATS.livingFlame, `LINA_FLAME_CLOAK_WISP_LO_${side}`, { partLayer: 'BODY' }
    ));
  }

  // ==========================================================================
  // 4. LONG SLENDER BARE UPPER ARMS, DELICATE GOLD BRACERS & SLENDER ROYAL SOLAR BLADE
  // ==========================================================================
  const upperArmProfile = [[0, 0.048], [0.5, 0.041], [1, 0.036]];
  const forearmProfile = [[0, 0.038], [0.55, 0.042], [1, 0.032]];
  bones.upper_arm_R.add(makePartMesh(createTaperedLimbGeo(upperArmProfile, 0.35, 9, 1.0, 1.04), LINA_MATS.skin, 'LINA_ARM_UPPER_R', { partLayer: 'BODY' }));
  bones.forearm_R.add(makePartMesh(createTaperedLimbGeo(forearmProfile, 0.33, 9, 1.04, 1.04), LINA_MATS.goldFiligree, 'LINA_GAUNTLET_R', { partLayer: 'BODY' }));
  bones.hand_R.add(makePartMesh(new THREE.SphereGeometry(0.040, 8, 6), LINA_MATS.skinBright, 'LINA_HAND_R', { partLayer: 'BODY' }));

  bones.upper_arm_L.add(makePartMesh(createTaperedLimbGeo(upperArmProfile, 0.35, 9, 1.0, 1.04), LINA_MATS.skin, 'LINA_ARM_UPPER_L', { partLayer: 'BODY' }));
  bones.forearm_L.add(makePartMesh(createTaperedLimbGeo(forearmProfile, 0.33, 9, 1.04, 1.04), LINA_MATS.goldFiligree, 'LINA_GAUNTLET_L', { partLayer: 'BODY' }));
  bones.hand_L.add(makePartMesh(new THREE.SphereGeometry(0.040, 8, 6), LINA_MATS.skinBright, 'LINA_HAND_L', { partLayer: 'BODY' }));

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
  // 5. FLAME-EMBROIDERED ROYAL PRINCESS SKIRT (Wavy woven flame hems + delicate curling fire wisps — ZERO TRIANGLES!)
  // ==========================================================================
  const frontFlapGeo = createCurvedPanelGeo(
    (v) => 0.115 * (1 - v * 0.82),
    (v) => 0.035 + v * 0.055,
    () => 0,
    0.58, 6, 4, 0.024
  );
  bones.skirt_front.add(makePartMesh(frontFlapGeo, LINA_MATS.bodiceRed, 'LINA_DRESS_HEM', { partLayer: 'DRESS_LEGS' }));

  const skirtBackGeo = createRipplingFlameCurtainGeo(
    (v) => 0.24 + v * 0.28,
    (v) => -0.02 - v * 0.26,
    () => 0,
    1.04, 4.0, 0.06, 9, 6, -0.072
  );
  bones.skirt_back.add(makePartMesh(skirtBackGeo, LINA_MATS.dressCrimson, 'LINA_DRESS_REAR', { partLayer: 'DRESS_LEGS' }));

  const skirtBackLineGeo = createCurvedPanelGeo(
    (v) => 0.21 + v * 0.23,
    (v) => 0.006 - v * 0.22,
    () => 0,
    0.98, 7, 5, -0.056
  );
  bones.skirt_back.add(makePartMesh(skirtBackLineGeo, LINA_MATS.dressLining, 'LINA_DRESS_LINING_REAR', { partLayer: 'DRESS_LEGS' }));

  // High-slit princess side skirt panels with woven golden flame motifs + ultra-delicate curling fire wisps rising softly off the hem!
  const skirtSideRGeo = createRipplingFlameCurtainGeo(
    (v) => 0.17 + v * 0.14,
    (v) => -0.02 - v * 0.14,
    (v) => -0.04 - v * 0.14,
    0.96, 3.0, 0.05, 8, 5, 0.046
  );
  bones.skirt_R.add(makePartMesh(skirtSideRGeo, LINA_MATS.dressCrimson, 'LINA_DRESS_RIGHT', { partLayer: 'DRESS_LEGS' }));
  const skirtWispR = addBone('skirt_wisp_R', bones.skirt_R, -0.17, -0.92, -0.09);
  skirtWispR.add(makePartMesh(createCurlingFlameStrandGeo(0.38, 0.030, -0.06, 0.04, 2.0, 0.7), LINA_MATS.livingFlame, 'LINA_SKIRT_FLAME_WISP_R', { partLayer: 'DRESS_LEGS' }));

  const skirtSideLGeo = createRipplingFlameCurtainGeo(
    (v) => 0.17 + v * 0.14,
    (v) => -0.02 - v * 0.14,
    (v) => 0.04 + v * 0.14,
    0.96, 3.0, 0.05, 8, 5, 0.046
  );
  bones.skirt_L.add(makePartMesh(skirtSideLGeo, LINA_MATS.dressCrimson, 'LINA_DRESS_LEFT', { partLayer: 'DRESS_LEGS' }));
  const skirtWispL = addBone('skirt_wisp_L', bones.skirt_L, 0.17, -0.92, -0.09);
  skirtWispL.add(makePartMesh(createCurlingFlameStrandGeo(0.38, 0.030, 0.06, 0.04, 2.0, 2.4), LINA_MATS.livingFlame, 'LINA_SKIRT_FLAME_WISP_L', { partLayer: 'DRESS_LEGS' }));

  // Long slender sculpted warm-skin thighs + sleek crimson-gold knee-high princess boots!
  const thighProfile = [[0, 0.070], [0.5, 0.056], [1, 0.045]];
  const calfProfile = [[0, 0.048], [0.42, 0.054], [1, 0.038]];
  for (const [side, thigh, calf, foot] of [
    ['R', bones.thigh_R, bones.calf_R, bones.foot_R],
    ['L', bones.thigh_L, bones.calf_L, bones.foot_L]
  ]) {
    thigh.add(makePartMesh(createTaperedLimbGeo(thighProfile, 0.565, 10, 1.0, 1.06), LINA_MATS.skin, `LINA_THIGH_${side}`, { partLayer: 'DRESS_LEGS' }));
    calf.add(makePartMesh(createTaperedLimbGeo(calfProfile, 0.565, 10, 1.04, 1.10), LINA_MATS.bootLeather, `LINA_GREAVE_${side}`, { partLayer: 'DRESS_LEGS' }));
    const kneeCap = makePartMesh(new THREE.OctahedronGeometry(0.040, 0), LINA_MATS.goldFiligree, `LINA_KNEE_GUARD_${side}`, { partLayer: 'DRESS_LEGS' });
    kneeCap.position.set(0, -0.02, 0.042);
    calf.add(kneeCap);
    const bootGeo = new THREE.BoxGeometry(0.082, 0.072, 0.205);
    const boot = makePartMesh(bootGeo, LINA_MATS.goldFiligree, `LINA_BOOT_${side}`, { partLayer: 'DRESS_LEGS' });
    boot.position.set(0, -0.026, 0.048);
    foot.add(boot);
  }

  // ==========================================================================
  // 6. OPTIONAL INSPECTION-ONLY CIRCLING FIRE RIBBONS (partLayer: 'FIRE' — 0 in body/attacks!)
  // ==========================================================================
  for (let i = 0; i < 2; i++) {
    const pts = [];
    for (let k = 0; k <= 20; k++) {
      const t = k / 20;
      const a = t * Math.PI * 2.5 + i * Math.PI;
      const r = 0.42 + Math.sin(t * Math.PI) * 0.14;
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0.20 + t * 1.92, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, 24, 0.032, 5, false);
    rig.rootGroup.add(makePartMesh(tube, LINA_MATS.fireRibbon, `LINA_FIRE_RIBBON_${i}`, { partLayer: 'FIRE' }));
  }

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

  // Flowing Cloak of Living Flames + vertical skirt drape
  bones.cloak_back.rotation.set(0.16, 0, 0);
  bones.cloak_L.rotation.set(0.12, -0.18, 0.14);
  bones.cloak_R.rotation.set(0.12, 0.18, -0.14);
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
function applyLinaFlameHairAndCloak(rig, { superSaiyan = 0, hairBurst = 0, cloakFlare = 0, cloakWingSpread = 0, cloakSweep = 0, fi = 0 } = {}) {
  const b = rig.bones;
  const r = rig.rest;
  const ssj = Math.max(0, Math.min(1.2, superSaiyan));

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
    const sway = Math.sin(fi * 1.55 + ph);
    const twist = Math.cos(fi * 1.30 + ph * 1.3);
    b[key].rotation.x = r[key].rot[0] + ssj * pitchUp + hairBurst * 0.42 + sway * (0.12 + ssj * 0.14);
    b[key].rotation.y = r[key].rot[1] + twist * (0.28 + ssj * 0.35);
    b[key].rotation.z = r[key].rot[2] + sgn * (ssj * spreadZ - hairBurst * 0.08) + sway * 0.10;
    const scY = r[key].scale[1] + ssj * growY + hairBurst * 0.28 + sway * 0.08;
    const scW = r[key].scale[0] + ssj * 0.38 + hairBurst * 0.12;
    b[key].scale.set(scW, Math.max(0.25, scY), scW);
  }

  // Lift her cascading flame mane upward during full Super-Saiyan OHK!
  if (ssj > 0.02 && b.hair_root) {
    b.hair_root.rotation.x += ssj * 1.34 + Math.sin(fi * 1.4) * 0.12 * ssj;
    if (b.hair_mid) b.hair_mid.rotation.x += ssj * 0.68;
    if (b.hair_tip) b.hair_tip.rotation.x += ssj * 0.52;
  }

  // 2. Cloak of Living Flames: ripples, twists, billows behind lunges, and spreads wide like fire wings in A07!
  const cloakWave = Math.sin(fi * 1.45);
  if (b.cloak_back && r.cloak_back) {
    b.cloak_back.rotation.x = r.cloak_back.rot[0] + cloakFlare * 0.56 + cloakSweep * 0.42 + cloakWave * 0.08;
    b.cloak_back.scale.set(1 + cloakWingSpread * 0.36, 1 + cloakFlare * 0.10 + cloakWave * 0.04, 1);
  }
  for (const [key, sgn, ph] of [['cloak_L', 1, 0.4], ['cloak_R', -1, 2.3]]) {
    if (!b[key] || !r[key]) continue;
    const w = Math.sin(fi * 1.6 + ph);
    b[key].rotation.x = r[key].rot[0] + cloakFlare * 0.34 + cloakSweep * 0.32 + w * 0.07;
    b[key].rotation.y = r[key].rot[1] - sgn * cloakWingSpread * 0.45 + w * 0.10;
    b[key].rotation.z = r[key].rot[2] + sgn * (cloakWingSpread * 0.86 + cloakFlare * 0.26) + w * 0.06;
    b[key].scale.set(1 + cloakWingSpread * 0.40, 1 + cloakWingSpread * 0.16, 1);
  }

  // 3. Individual Curling Flame Wisps on Cloak & Skirt: dance & twist upward like real rising tongues of fire!
  const wispBones = [
    ['cloak_wisp_hi_L', 0.3], ['cloak_wisp_lo_L', 1.7],
    ['cloak_wisp_hi_R', 2.8], ['cloak_wisp_lo_R', 4.1],
    ['skirt_wisp_L', 1.1],    ['skirt_wisp_R', 3.4]
  ];
  for (const [wKey, ph] of wispBones) {
    if (!b[wKey] || !r[wKey]) continue;
    const dance = Math.sin(fi * 1.85 + ph);
    const curl = Math.cos(fi * 1.45 + ph * 1.2);
    b[wKey].rotation.x = r[wKey].rot[0] + dance * 0.22;
    b[wKey].rotation.y = r[wKey].rot[1] + curl * 0.55;
    b[wKey].rotation.z = r[wKey].rot[2] + dance * 0.18;
    const grow = 0.85 + cloakFlare * 0.35 + ssj * 0.45 + dance * 0.16;
    b[wKey].scale.set(0.95 + ssj * 0.25, Math.max(0.55, grow), 0.95 + ssj * 0.25);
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
    // A01 SOLAR GREATWAVE: Monotonic 190° semicircular overhead-to-ground downward cleave along +Z!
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
      cloakFlare: load * 0.25 + mid * 0.45 + slash * 0.85,
      cloakWingSpread: load * 0.22 + slash * 0.38,
      cloakSweep: slash * 0.85,
      fi: f
    };
  } else if (attackId === 'A02') {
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
      cloakFlare: burst * 0.90,
      cloakWingSpread: burst * 0.78,
      fi: f
    };
  } else if (attackId === 'A03') {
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
      cloakWingSpread: raise * 0.32 + slam * 0.58,
      cloakSweep: slam * 0.65,
      fi: f
    };
  } else if (attackId === 'A04') {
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
      cloakFlare: call * 0.68 + pull * 0.45,
      cloakWingSpread: call * 0.48,
      fi: f
    };
  } else if (attackId === 'A05') {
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
      cloakFlare: charge * 0.35 + snap * 0.78,
      cloakWingSpread: snap * 0.45,
      cloakSweep: snap * 0.55,
      fi: f
    };
  } else if (attackId === 'A06') {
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
      cloakWingSpread: thrust * 0.36,
      cloakSweep: thrust * 0.95,
      fi: f
    };
  } else {
    // A07 SOLAR SUPERNOVA OHK — FULL SUPER-SAIYAN LIVING-FLAME ASCENSION!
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
      cloakFlare: ascend * 0.45 + rebirth * 0.95,
      cloakWingSpread: ascend * 0.52 + rebirth * 1.08,
      fi: f
    };
  }

  applyAnatomicalPose(rig, p);
  applyLinaFlameHairAndCloak(rig, flameFx);
}
