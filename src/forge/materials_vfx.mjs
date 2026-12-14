/**
 * KIZUNA IN-HOUSE FORGE — 9-LAYER MATERIAL/VFX CONTRACT & PHYSICAL CRYSTAL SHELL MODIFIER
 *
 * Strictly separates Physical Material, Surface Detail, Emission, Attached Energy,
 * Aura, Active Spell, Contact, Impact, and Residue layers across both WebGL and 128x74 ASCII.
 * Implements non-destructive outward-extruded faceted Crystal Shell Growth geometry.
 */
import * as THREE from 'three';
import { hexToRgb } from '../../kizuna-2-handoff/scripts/lib/kizuna_3d_skeletal_engine.mjs';

export const MATERIAL_VFX_LAYERS = Object.freeze([
  'physical',
  'surfaceDetail',
  'emission',
  'attachedEnergy',
  'aura',
  'activeSpell',
  'contact',
  'impact',
  'residue'
]);

export const MATERIAL_SURFACE_PRESETS = Object.freeze({
  steel: {
    id: 'steel',
    label: 'Tempered Steel',
    bank: 'metal',
    baseHex: '#b4c2d4',
    shadowHex: '#435166',
    hiHex: '#f8fafc',
    accentHex: '#dbeafe',
    detailPattern: 'plate_ribs',
    metalness: 0.85,
    roughness: 0.28
  },
  crystal: {
    id: 'crystal',
    label: 'Faceted Crystal',
    bank: 'glow',
    baseHex: '#7dd3fc',
    shadowHex: '#1e40af',
    hiHex: '#f0f9ff',
    accentHex: '#bae6fd',
    detailPattern: 'crystal_facets',
    emissive: true,
    metalness: 0.30,
    roughness: 0.12
  },
  gold: {
    id: 'gold',
    label: 'Gilded Imperial Gold',
    bank: 'gold',
    baseHex: '#e6b84c',
    shadowHex: '#7c5316',
    hiHex: '#fef9c3',
    accentHex: '#fde047',
    detailPattern: 'filigree',
    metalness: 0.92,
    roughness: 0.22
  },
  obsidian: {
    id: 'obsidian',
    label: 'Volcanic Obsidian',
    bank: 'dark',
    baseHex: '#2c2938',
    shadowHex: '#111018',
    hiHex: '#8b83a8',
    accentHex: '#a855f7',
    detailPattern: 'dragon_scales',
    metalness: 0.45,
    roughness: 0.42
  },
  bone: {
    id: 'bone',
    label: 'Ancient Carved Bone',
    bank: 'armor',
    baseHex: '#e7dec8',
    shadowHex: '#786c57',
    hiHex: '#fffcf2',
    accentHex: '#d6c7a9',
    detailPattern: 'smooth',
    metalness: 0.05,
    roughness: 0.68
  },
  cloth: {
    id: 'cloth',
    label: 'Heavy Royal Weave',
    bank: 'cloth',
    baseHex: '#8f2438',
    shadowHex: '#3f0e1b',
    hiHex: '#f4728c',
    accentHex: '#fbbf24',
    detailPattern: 'pleats',
    metalness: 0.0,
    roughness: 0.84
  },
  skin: {
    id: 'skin',
    label: 'Warm Porcelain Skin',
    bank: 'skin',
    baseHex: '#f2c8b4',
    shadowHex: '#a8725d',
    hiHex: '#fff0e8',
    accentHex: '#ffd8c4',
    detailPattern: null,
    metalness: 0.0,
    roughness: 0.62
  },
  chitin: {
    id: 'chitin',
    label: 'Iridescent Chitin',
    bank: 'chitin',
    baseHex: '#4f3a65',
    shadowHex: '#1f142b',
    hiHex: '#c4b5fd',
    accentHex: '#fbbf24',
    detailPattern: 'chitin_ribs',
    metalness: 0.35,
    roughness: 0.34
  }
});

export function createDefaultNineLayerSpec(overrides = {}) {
  return {
    physical: { presetId: 'steel', baseHex: '#b4c2d4', metalness: 0.85, roughness: 0.28, ...(overrides.physical || {}) },
    surfaceDetail: { pattern: 'plate_ribs', contrast: 1.0, ...(overrides.surfaceDetail || {}) },
    emission: { enabled: false, glowHex: '#38bdf8', intensity: 0.0, ...(overrides.emission || {}) },
    attachedEnergy: { route: 'none', energyType: 'solar', intensity: 0.0, ...(overrides.attachedEnergy || {}) },
    aura: { preset: 'none', radius: 0.85, intensity: 0.0, ...(overrides.aura || {}) },
    activeSpell: { circle: 'none', colorHex: '#38bdf8', telegraphScale: 1.0, ...(overrides.activeSpell || {}) },
    contact: { footstepType: 'sparks', intensity: 0.5, ...(overrides.contact || {}) },
    impact: { flashHex: '#ffffff', shockwaveRadius: 1.2, ...(overrides.impact || {}) },
    residue: { type: 'none', lifetimeSec: 2.5, ...(overrides.residue || {}) }
  };
}

function shadeRgbArray(rgb, factor) {
  return rgb.map((c) => Math.max(0, Math.min(255, Math.round(c * factor))));
}

/**
 * Applies physical, surfaceDetail, and emission layers directly to a mesh or group
 * while preserving the structured 9-layer spec on `userData.nineLayerMaterial`.
 */
export function applyMaterialLayerSpec(targetObj, layerSpec = {}) {
  if (!targetObj) return;
  const merged = createDefaultNineLayerSpec(layerSpec);
  const preset = MATERIAL_SURFACE_PRESETS[merged.physical.presetId] || MATERIAL_SURFACE_PRESETS.steel;
  const baseHex = merged.physical.baseHex || preset.baseHex;
  const baseRgb = hexToRgb(baseHex);
  const shadowRgb = preset.baseHex === baseHex ? hexToRgb(preset.shadowHex) : shadeRgbArray(baseRgb, 0.48);
  const hiRgb = preset.baseHex === baseHex ? hexToRgb(preset.hiHex) : shadeRgbArray(baseRgb, 1.38).map((v) => Math.min(255, v + 18));
  const explicitPattern = layerSpec?.surfaceDetail?.pattern;
  const detailPattern = explicitPattern === 'smooth'
    ? null
    : (explicitPattern !== undefined ? explicitPattern : preset.detailPattern);
  const emissive = !!(merged.emission.enabled || preset.emissive);
  const glowHex = merged.emission.glowHex || preset.hiHex;

  targetObj.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.userData = {
      ...(obj.userData || {}),
      bank: preset.bank,
      baseRgb,
      shadowRgb,
      hiRgb,
      accentRgb: emissive ? hexToRgb(glowHex) : hexToRgb(preset.accentHex || preset.hiHex),
      detailPattern,
      emissive,
      nineLayerMaterial: merged
    };
    if (obj.material) {
      if (obj.material.color?.set) obj.material.color.set(baseHex);
      if ('emissive' in obj.material && obj.material.emissive?.set) {
        obj.material.emissive.set(emissive ? glowHex : '#000000');
      }
      if ('emissiveIntensity' in obj.material) {
        obj.material.emissiveIntensity = emissive ? Math.max(0.25, merged.emission.intensity || 0.75) : 0;
      }
      if ('metalness' in obj.material) obj.material.metalness = merged.physical.metalness ?? preset.metalness;
      if ('roughness' in obj.material) obj.material.roughness = merged.physical.roughness ?? preset.roughness;
    }
  });
}

function createPrismaticCrystalClusterGeo(radius = 0.048, height = 0.16) {
  const geo = new THREE.CylinderGeometry(radius * 0.18, radius, height, 6, 1);
  geo.translate(0, height * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

const CRYSTAL_GROUP_NAME = 'FORGE_MODIFIER_CRYSTAL_SHELL';

/**
 * Removes all non-destructive Crystal Shell modifier nodes cleanly, restoring
 * the pre-modifier mesh silhouette byte-for-byte.
 */
export function removeCrystalShellModifier(rig) {
  if (!rig?.rootGroup) return { removed: 0 };
  let removed = 0;
  const targets = [];
  rig.rootGroup.traverse((obj) => {
    if (obj.name === CRYSTAL_GROUP_NAME || obj.userData?.modifierId === 'crystal_shell_growth') {
      targets.push(obj);
    }
  });
  for (const node of targets) {
    node.parent?.remove(node);
    node.traverse((ch) => {
      if (ch.isMesh) {
        ch.geometry?.dispose?.();
        if (Array.isArray(ch.material)) ch.material.forEach((m) => m?.dispose?.());
        else ch.material?.dispose?.();
      }
    });
    removed++;
  }
  if (rig.modifiers) {
    rig.modifiers = rig.modifiers.filter((m) => m.id !== 'crystal_shell_growth');
  }
  return { removed };
}

/**
 * Non-destructive Physical Crystal Shell Growth modifier:
 * Generates real normal-extruded faceted crystal shell plates AND outward crystal spires
 * attached directly to the targeted bone/mesh hierarchy so WebGL 3D and 128x74 ASCII
 * display genuine physical crystalline growth rather than flat surface recoloring.
 */
export function applyCrystalShellModifier(rig, options = {}) {
  if (!rig?.rootGroup) throw new Error('applyCrystalShellModifier requires a built rig');
  removeCrystalShellModifier(rig);

  if (options.enabled === false) {
    return { applied: false, spireCount: 0, shellPlateCount: 0 };
  }

  const targetBones = Array.isArray(options.targetBones) && options.targetBones.length > 0
    ? options.targetBones
    : ['chest', 'upper_arm_R', 'forearm_R', 'upper_arm_L'];
  const shellThickness = Math.max(0.008, Math.min(0.08, Number(options.shellThickness) || 0.026));
  const spireLen = Math.max(0.08, Math.min(0.45, Number(options.spireLength) || 0.19));
  const spireRadius = Math.max(0.018, Math.min(0.10, Number(options.spireRadius) || 0.044));
  const density = Math.max(2, Math.min(18, Math.round(Number(options.density) || 6)));
  const crystalHex = options.crystalHex || '#7dd3fc';
  const hiHex = options.edgeHex || '#f0f9ff';
  const shadowHex = options.shadowHex || '#1e3a8a';

  const crystalUserData = {
    partObjId: 'MODIFIER_CRYSTAL_SHELL',
    partLayer: 'ARMOR',
    bank: 'glow',
    baseRgb: hexToRgb(crystalHex),
    shadowRgb: hexToRgb(shadowHex),
    hiRgb: hexToRgb(hiHex),
    accentRgb: hexToRgb(hiHex),
    detailPattern: 'crystal_facets',
    emissive: true,
    modifierId: 'crystal_shell_growth'
  };

  let spireCount = 0;
  let shellPlateCount = 0;
  const upAxis = new THREE.Vector3(0, 1, 0);
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();
  const centroid = new THREE.Vector3();

  rig.rootGroup.updateMatrixWorld(true);

  for (const bName of targetBones) {
    const bone = rig.bones?.[bName];
    if (!bone) continue;

    const shellGrp = new THREE.Group();
    shellGrp.name = CRYSTAL_GROUP_NAME;
    shellGrp.userData = { modifierId: 'crystal_shell_growth', targetBone: bName, forgeSlot: 'modifier_crystal' };

    // Gather direct/slot child meshes belonging to this bone (before adding shellGrp)
    const sourceMeshes = [];
    for (const ch of bone.children) {
      if (ch.name === CRYSTAL_GROUP_NAME) continue;
      ch.traverse((m) => {
        if (m.isMesh && m.visible && m.geometry?.attributes?.position) {
          sourceMeshes.push(m);
        }
      });
    }

    if (sourceMeshes.length === 0) {
      // Fallback: sample bone origin ring so even bare limbs receive physical crystal encrustation
      const fallbackRing = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085 + shellThickness, 0),
        new THREE.MeshBasicMaterial({ color: crystalHex, side: THREE.DoubleSide })
      );
      fallbackRing.scale.set(1.18, 1.35, 1.12);
      fallbackRing.name = `CRYSTAL_SHELL_CORE_${bName}`;
      fallbackRing.userData = { ...crystalUserData };
      shellGrp.add(fallbackRing);
      shellPlateCount++;
      for (let s = 0; s < density; s++) {
        const ang = (s / density) * Math.PI * 2;
        const spire = new THREE.Mesh(
          createPrismaticCrystalClusterGeo(spireRadius, spireLen * (0.85 + (s % 3) * 0.22)),
          new THREE.MeshBasicMaterial({ color: hiHex, side: THREE.DoubleSide })
        );
        const dir = new THREE.Vector3(Math.cos(ang), 0.38, Math.sin(ang)).normalize();
        spire.position.copy(dir).multiplyScalar(0.06 + shellThickness);
        spire.quaternion.setFromUnitVectors(upAxis, dir);
        spire.name = `CRYSTAL_SHELL_SPIRE_${bName}_${s}`;
        spire.userData = { ...crystalUserData };
        shellGrp.add(spire);
        spireCount++;
      }
    } else {
      const boneInvWorld = new THREE.Matrix4().copy(bone.matrixWorld).invert();
      const meshToBone = new THREE.Matrix4();

      for (let mIdx = 0; mIdx < Math.min(3, sourceMeshes.length); mIdx++) {
        const srcMesh = sourceMeshes[mIdx];
        const pos = srcMesh.geometry.attributes.position;
        const idx = srcMesh.geometry.index;
        const triCount = idx ? idx.count / 3 : pos.count / 3;
        if (triCount < 1) continue;

        meshToBone.multiplyMatrices(boneInvWorld, srcMesh.matrixWorld);

        // 1. Outward normal-offset faceted crystal shell overlay mesh
        const shellPos = new Float32Array(pos.count * 3);
        const normAttr = srcMesh.geometry.attributes.normal;
        const vTmp = new THREE.Vector3();
        const nTmp = new THREE.Vector3();
        const normalMat = new THREE.Matrix3().getNormalMatrix(meshToBone);
        for (let vi = 0; vi < pos.count; vi++) {
          vTmp.fromBufferAttribute(pos, vi).applyMatrix4(meshToBone);
          if (normAttr) {
            nTmp.fromBufferAttribute(normAttr, vi).applyMatrix3(normalMat).normalize();
          } else {
            nTmp.copy(vTmp).normalize();
          }
          vTmp.addScaledVector(nTmp, shellThickness);
          shellPos[vi * 3] = vTmp.x;
          shellPos[vi * 3 + 1] = vTmp.y;
          shellPos[vi * 3 + 2] = vTmp.z;
        }
        const shellGeo = new THREE.BufferGeometry();
        shellGeo.setAttribute('position', new THREE.BufferAttribute(shellPos, 3));
        if (idx) shellGeo.setIndex(idx.clone());
        shellGeo.computeVertexNormals();

        const shellPlate = new THREE.Mesh(
          shellGeo,
          new THREE.MeshBasicMaterial({ color: crystalHex, side: THREE.DoubleSide })
        );
        shellPlate.name = `CRYSTAL_SHELL_FACE_${bName}_${mIdx}`;
        shellPlate.userData = { ...crystalUserData };
        shellGrp.add(shellPlate);
        shellPlateCount++;

        // 2. Grow faceted hexagonal crystal spires outward along sampled triangle normals
        const step = Math.max(1, Math.floor(triCount / density));
        let grownForMesh = 0;
        for (let t = 0; t < triCount && grownForMesh < density; t += step) {
          const i0 = idx ? idx.getX(t * 3) : t * 3;
          const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
          const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
          v0.fromBufferAttribute(pos, i0).applyMatrix4(meshToBone);
          v1.fromBufferAttribute(pos, i1).applyMatrix4(meshToBone);
          v2.fromBufferAttribute(pos, i2).applyMatrix4(meshToBone);
          e1.subVectors(v1, v0);
          e2.subVectors(v2, v0);
          fn.crossVectors(e1, e2);
          if (fn.lengthSq() < 1e-8) continue;
          fn.normalize();
          centroid.copy(v0).add(v1).add(v2).divideScalar(3);

          // Ensure normal points outward from centroid/bone center
          if (fn.dot(centroid) < 0) fn.negate();

          const h = spireLen * (0.78 + ((grownForMesh * 37) % 10) * 0.055);
          const spire = new THREE.Mesh(
            createPrismaticCrystalClusterGeo(spireRadius, h),
            new THREE.MeshBasicMaterial({ color: grownForMesh % 2 === 0 ? crystalHex : hiHex, side: THREE.DoubleSide })
          );
          spire.position.copy(centroid).addScaledVector(fn, shellThickness * 0.6);
          spire.quaternion.setFromUnitVectors(upAxis, fn);
          spire.name = `CRYSTAL_SHELL_SPIRE_${bName}_${mIdx}_${grownForMesh}`;
          spire.userData = { ...crystalUserData };
          shellGrp.add(spire);
          spireCount++;
          grownForMesh++;
        }
      }
    }

    bone.add(shellGrp);
  }

  rig.modifiers = [
    ...(rig.modifiers || []).filter((m) => m.id !== 'crystal_shell_growth'),
    { id: 'crystal_shell_growth', enabled: true, targetBones, shellThickness, spireLen, density, crystalHex }
  ];
  rig.rootGroup.updateMatrixWorld(true);

  return {
    applied: true,
    spireCount,
    shellPlateCount,
    targetBones
  };
}
