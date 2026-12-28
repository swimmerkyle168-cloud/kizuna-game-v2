/**
 * KIZUNA — Drop-In .GLB 3D Model & Custom PBR Texture Pipeline
 *
 * Loads external sculpted .GLB / .glTF assets and seamless PBR texture sets
 * (Diffuse / Normal / Roughness / AO), auto-normalizes meshes to KIZUNA's
 * 38-degree GROUND_ANCHOR (X/Z centered at 0, min.y === 0), applies ACES-safe
 * MeshStandardMaterial calibration with PCF shadows, binds GLTF animations to a
 * zero-allocation 60 Hz step helper, and auto-derives Sobel normal + roughness
 * maps whenever only a Diffuse texture is supplied.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { inferAsciiMaterialFamily, tagAsciiMaterialFamily } from './webgl_ascii_shader.mjs';
import { resolveCanonicalEntityScale } from './projection_38deg.mjs';

export const GLB_MODEL_CATEGORIES = Object.freeze([
  'characters',
  'bosses',
  'props',
  'textures',
]);

export const NANO_BANANA_PRO_PROMPTS = Object.freeze({
  characterSculpt: {
    id: 'characterSculpt',
    label: 'Character / Boss Concept -> 3D Sculpt',
    prompt:
      'Dark-fantasy grimdark RPG warrior / boss concept, full-body front A-pose, crisp sculpted silhouette, weathered dark-slate steel armor, leather straps, rune-etched brass trim, high-contrast directional chiaroscuro lighting, neutral flat #1a1e28 studio backdrop, no ground shadows, no text, clean geometry ready for 3D image-to-mesh GLB conversion.',
  },
  propSculpt: {
    id: 'propSculpt',
    label: 'Gothic Cathedral Prop -> 3D .GLB',
    prompt:
      'Diablo II style dark-fantasy cathedral architectural prop (fluted obsidian pillar / iron fire brazier / stone shrine altar), isolated three-quarter isometric angle, clean beveled stonework, carved gothic arches and ironwork, flat neutral slate backdrop, zero text, crisp material separation ready for GLB mesh generation.',
  },
  pbrStoneTexture: {
    id: 'pbrStoneTexture',
    label: 'Seamless Flagstone / Metal PBR Diffuse',
    prompt:
      'Seamless tileable top-down flat-lit PBR albedo texture of weathered dark-fantasy gothic cathedral flagstones, beveled ashlar slate stone blocks with thin recessed mortar seams and subtle moss crevices, completely even orthographic top-down lighting with zero cast shadows, 1024x1024 seamless texture.',
  },
});

const _tmpBox = new THREE.Box3();
const _tmpSize = new THREE.Vector3();
const _tmpCenter = new THREE.Vector3();
const _bufferCache = new Map();
const _gltfLoader = new GLTFLoader();

const SOCKET_MATCHERS = [
  ['head', /(?:^|[_-])(head|skull|helm|crown)/i],
  ['chest', /(?:^|[_-])(chest|torso|spine2|upperbody)/i],
  ['back_prop', /(?:^|[_-])(back|wing|cape|cloak|mantle)/i],
  ['weapon_R', /(?:^|[_-])(weapon_r|righthand|hand_r|r_hand)/i],
  ['weapon_L', /(?:^|[_-])(weapon_l|lefthand|hand_l|l_hand)/i],
  ['pelvis', /(?:^|[_-])(pelvis|hips|root_bone|waist)/i],
];

/**
 * Pure pixel-level Sobel normal + roughness + AO derivation from RGBA albedo data.
 * Uses wrap-around sampling so tiled textures remain 100% seamless across edges.
 */
export function deriveSobelNormalAndRoughnessRgba(rgba, width, height, strength = 2.4) {
  const w = Math.max(2, Math.round(Number(width) || 2));
  const h = Math.max(2, Math.round(Number(height) || 2));
  const count = w * h;
  const lum = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const o = i * 4;
    const r = (rgba[o] || 0) / 255;
    const g = (rgba[o + 1] || 0) / 255;
    const b = (rgba[o + 2] || 0) / 255;
    lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  const normalRgba = new Uint8ClampedArray(count * 4);
  const roughnessRgba = new Uint8ClampedArray(count * 4);
  const aoRgba = new Uint8ClampedArray(count * 4);
  const sobelStrength = Math.max(0.2, Math.min(8.0, Number(strength) || 2.4));

  for (let y = 0; y < h; y++) {
    const ym1 = (y - 1 + h) % h;
    const yp1 = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xm1 = (x - 1 + w) % w;
      const xp1 = (x + 1) % w;

      const tl = lum[ym1 * w + xm1];
      const tc = lum[ym1 * w + x];
      const tr = lum[ym1 * w + xp1];
      const ml = lum[y * w + xm1];
      const mc = lum[y * w + x];
      const mr = lum[y * w + xp1];
      const bl = lum[yp1 * w + xm1];
      const bc = lum[yp1 * w + x];
      const br = lum[yp1 * w + xp1];

      const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);

      let nx = -gx * sobelStrength;
      let ny = -gy * sobelStrength;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      normalRgba[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normalRgba[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalRgba[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalRgba[idx + 3] = 255;

      // Darker stone crevices -> higher roughness & stronger AO occlusion
      const roughVal = Math.round(Math.max(104, Math.min(244, (0.94 - mc * 0.42) * 255)));
      roughnessRgba[idx] = roughVal;
      roughnessRgba[idx + 1] = roughVal;
      roughnessRgba[idx + 2] = roughVal;
      roughnessRgba[idx + 3] = 255;

      const aoVal = Math.round(Math.max(132, Math.min(255, (0.55 + mc * 0.45) * 255)));
      aoRgba[idx] = aoVal;
      aoRgba[idx + 1] = aoVal;
      aoRgba[idx + 2] = aoVal;
      aoRgba[idx + 3] = 255;
    }
  }

  return { width: w, height: h, normalRgba, roughnessRgba, aoRgba };
}

/**
 * Calibrates any imported Three.js material to KIZUNA's ACES dark-fantasy PBR pipeline.
 */
export function calibrateGlbMaterial(material, options = {}) {
  const maxMetalness = Number.isFinite(options.maxMetalness) ? options.maxMetalness : 0.45;
  const minRoughness = Number.isFinite(options.minRoughness) ? options.minRoughness : 0.28;

  if (!material) {
    return new THREE.MeshStandardMaterial({ color: 0x6b7c93, roughness: 0.78, metalness: 0.12 });
  }

  let stdMat = material;
  if (!material.isMeshStandardMaterial) {
    stdMat = new THREE.MeshStandardMaterial({
      name: material.name || 'glb_std',
      color: material.color ? material.color.clone() : new THREE.Color(0x94a3b8),
      map: material.map || null,
      emissive: material.emissive ? material.emissive.clone() : new THREE.Color(0x000000),
      emissiveIntensity: Number.isFinite(material.emissiveIntensity) ? material.emissiveIntensity : 0.45,
      transparent: Boolean(material.transparent),
      opacity: Number.isFinite(material.opacity) ? material.opacity : 1,
      side: material.side ?? THREE.FrontSide,
      roughness: 0.76,
      metalness: 0.14,
    });
  }

  if (stdMat.map && 'colorSpace' in stdMat.map) {
    stdMat.map.colorSpace = THREE.SRGBColorSpace;
  }
  if (stdMat.emissiveMap && 'colorSpace' in stdMat.emissiveMap) {
    stdMat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  if (stdMat.normalMap && 'colorSpace' in stdMat.normalMap) {
    stdMat.normalMap.colorSpace = THREE.NoColorSpace;
  }
  if (stdMat.roughnessMap && 'colorSpace' in stdMat.roughnessMap) {
    stdMat.roughnessMap.colorSpace = THREE.NoColorSpace;
  }
  if (stdMat.metalnessMap && 'colorSpace' in stdMat.metalnessMap) {
    stdMat.metalnessMap.colorSpace = THREE.NoColorSpace;
  }
  if (stdMat.aoMap && 'colorSpace' in stdMat.aoMap) {
    stdMat.aoMap.colorSpace = THREE.NoColorSpace;
  }

  // Clamp extreme black-mirror metalness when no HDR environment cubemap is bound
  stdMat.metalness = Math.max(0, Math.min(maxMetalness, Number.isFinite(stdMat.metalness) ? stdMat.metalness : 0.15));
  stdMat.roughness = Math.max(minRoughness, Math.min(0.98, Number.isFinite(stdMat.roughness) ? stdMat.roughness : 0.75));
  // Bind authoritative ASCII material family ID so GLB meshes enter the 15-material-ID shader path with zero RGB guessing
  const fam = options.materialFamily || inferAsciiMaterialFamily(stdMat);
  tagAsciiMaterialFamily(stdMat, fam);
  stdMat.needsUpdate = true;
  return stdMat;
}

/**
 * Wraps and normalizes an imported GLB scene group so it snaps cleanly onto KIZUNA's
 * 38-degree GROUND_ANCHOR (`min.y === 0`), centers on X/Z = 0, scales cleanly, casts
 * real PCF shadows, and exposes calibrated PBR materials + socket metadata.
 */
export function normalizeGlbGroupGroundAnchor(sourceGroup, options = {}) {
  const rootGroup = new THREE.Group();
  rootGroup.name = options.name || 'glb_ground_anchor_root';
  const modelPivot = new THREE.Group();
  modelPivot.name = 'glb_model_pivot';
  rootGroup.add(modelPivot);

  if (sourceGroup) {
    modelPivot.add(sourceGroup);
  }

  let meshCount = 0;
  let materialCount = 0;
  let vertexCount = 0;
  const sockets = Object.create(null);
  const visitedMats = new Set();

  rootGroup.traverse((node) => {
    if (node.name) {
      for (let i = 0; i < SOCKET_MATCHERS.length; i++) {
        const [slotName, rx] = SOCKET_MATCHERS[i];
        if (!sockets[slotName] && rx.test(node.name)) {
          sockets[slotName] = node;
        }
      }
    }
    if (node.isMesh) {
      meshCount++;
      node.castShadow = options.castShadow !== false;
      node.receiveShadow = options.receiveShadow !== false;
      const posAttr = node.geometry?.attributes?.position;
      if (posAttr) vertexCount += posAttr.count || 0;
      if (node.geometry && !node.geometry.attributes?.normal) {
        node.geometry.computeVertexNormals();
      }
      if (Array.isArray(node.material)) {
        node.material = node.material.map((m) => calibrateGlbMaterial(m, options));
        for (const m of node.material) visitedMats.add(m);
      } else {
        node.material = calibrateGlbMaterial(node.material, options);
        visitedMats.add(node.material);
      }
    }
  });
  materialCount = visitedMats.size;

  rootGroup.updateMatrixWorld(true);
  _tmpBox.setFromObject(modelPivot);

  let scaleFactor = 1.0;
  if (!_tmpBox.isEmpty()) {
    _tmpBox.getSize(_tmpSize);
    _tmpBox.getCenter(_tmpCenter);

    const explicitTargetHeight = Number(options.targetHeight);
    const canonicalHeight = (!Number.isFinite(explicitTargetHeight) && options.entityKind)
      ? resolveCanonicalEntityScale(options.entityKind, options.subId || '', '3d', { instanceScale: options.instanceScale }).finalScale
      : NaN;
    const targetHeight = Number.isFinite(explicitTargetHeight) ? explicitTargetHeight : canonicalHeight;
    const targetRadius = Number(options.targetRadius);
    if (Number.isFinite(targetHeight) && targetHeight > 0 && _tmpSize.y > 1e-4) {
      scaleFactor = targetHeight / _tmpSize.y;
    } else if (Number.isFinite(targetRadius) && targetRadius > 0) {
      const horizMax = Math.max(_tmpSize.x, _tmpSize.z, _tmpSize.y, 1e-4);
      scaleFactor = (targetRadius * 2) / horizMax;
    }

    const userScale = Number.isFinite(options.scale) && options.scale > 0 ? options.scale : 1.0;
    scaleFactor *= userScale;

    modelPivot.scale.setScalar(scaleFactor);
    modelPivot.updateMatrixWorld(true);
    _tmpBox.setFromObject(modelPivot);
    _tmpBox.getCenter(_tmpCenter);

    // Center X/Z around 0 and snap exact min.y to GROUND_ANCHOR (y = 0)
    const yOffset = Number.isFinite(options.offsetY) ? options.offsetY : 0;
    modelPivot.position.set(
      -_tmpCenter.x,
      -_tmpBox.min.y + yOffset,
      -_tmpCenter.z,
    );
    rootGroup.updateMatrixWorld(true);
    _tmpBox.setFromObject(rootGroup);
  }

  _tmpBox.getSize(_tmpSize);
  _tmpBox.getCenter(_tmpCenter);

  return {
    rootGroup,
    modelPivot,
    scaleFactor,
    meshCount,
    materialCount,
    vertexCount,
    sockets,
    bounds: {
      min: _tmpBox.isEmpty() ? [0, 0, 0] : [_tmpBox.min.x, _tmpBox.min.y, _tmpBox.min.z],
      max: _tmpBox.isEmpty() ? [0, 0, 0] : [_tmpBox.max.x, _tmpBox.max.y, _tmpBox.max.z],
      size: _tmpBox.isEmpty() ? [0, 0, 0] : [_tmpSize.x, _tmpSize.y, _tmpSize.z],
      center: _tmpBox.isEmpty() ? [0, 0, 0] : [_tmpCenter.x, _tmpCenter.y, _tmpCenter.z],
    },
  };
}

/**
 * Resolves bytes/ArrayBuffer from a URL string, File/Blob, ArrayBuffer, or TypedArray.
 */
async function resolveGlbArrayBuffer(source) {
  if (source instanceof ArrayBuffer) return source;
  if (ArrayBuffer.isView(source)) {
    return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
  }
  if (typeof Blob !== 'undefined' && source instanceof Blob) {
    return source.arrayBuffer();
  }
  if (typeof source === 'string' && source.trim()) {
    const url = source.trim();
    const cached = _bufferCache.get(url);
    if (cached) return cached;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch GLB "${url}" (${res.status})`);
    }
    const buf = await res.arrayBuffer();
    if (!url.startsWith('blob:')) {
      _bufferCache.set(url, buf);
    }
    return buf;
  }
  throw new Error('Unsupported GLB asset source.');
}

/**
 * Maps GLTF animation clips into KIZUNA's standard action slots (`idle`, `walk`,
 * `run`, `attack`, `intro`, `defeat`) and creates a pre-allocated Action controller.
 */
export function bindGlbAnimationActions(rootGroup, animations = []) {
  const clips = Array.isArray(animations) ? animations : [];
  const mixer = new THREE.AnimationMixer(rootGroup);
  const actionsBySlot = Object.create(null);
  const allActions = [];

  for (let i = 0; i < clips.length; i++) {
    const clip = clips[i];
    if (!clip) continue;
    const action = mixer.clipAction(clip);
    allActions.push(action);
    const n = String(clip.name || '').toLowerCase();
    if (/idle|stand|breath/.test(n) && !actionsBySlot.idle) actionsBySlot.idle = action;
    else if (/walk|move|stride/.test(n) && !actionsBySlot.walk) actionsBySlot.walk = action;
    else if (/run|sprint|dash|charge/.test(n) && !actionsBySlot.run) actionsBySlot.run = action;
    else if (/attack|slash|cast|strike|swing/.test(n) && !actionsBySlot.attack) actionsBySlot.attack = action;
    else if (/intro|spawn|taunt/.test(n) && !actionsBySlot.intro) actionsBySlot.intro = action;
    else if (/death|defeat|die|fall/.test(n) && !actionsBySlot.defeat) actionsBySlot.defeat = action;
    if (!actionsBySlot[n] && n) actionsBySlot[n] = action;
  }

  if (!actionsBySlot.idle && allActions.length > 0) {
    actionsBySlot.idle = allActions[0];
  }

  let activeAction = null;
  let activeSlot = '';

  function playSlot(slotName = 'idle') {
    const key = String(slotName || 'idle').toLowerCase();
    const nextAction = actionsBySlot[key] || actionsBySlot.idle || null;
    if (!nextAction || nextAction === activeAction) return activeAction;
    if (activeAction) {
      activeAction.fadeOut(0.14);
    }
    nextAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.14).play();
    activeAction = nextAction;
    activeSlot = key;
    return activeAction;
  }

  if (actionsBySlot.idle) {
    playSlot('idle');
  }

  return {
    mixer,
    clips,
    actionsBySlot,
    playSlot,
    getActiveSlot: () => activeSlot,
  };
}

/**
 * Zero-allocation frame step helper for a loaded GLB animation mixer.
 */
export function stepGlbAnimationMixer(mixer, dt = 1 / 60) {
  if (!mixer || typeof mixer.update !== 'function') return;
  const clamped = Math.max(0, Math.min(0.05, Number.isFinite(dt) ? dt : 1 / 60));
  mixer.update(clamped);
}

/**
 * Disposes geometry, materials, textures, and mixer bindings for a GLB asset.
 */
export function disposeAsciiGlbAsset(asset) {
  if (!asset) return;
  try {
    asset.mixer?.stopAllAction?.();
    if (asset.rootGroup) {
      asset.mixer?.uncacheRoot?.(asset.rootGroup);
      asset.rootGroup.traverse((obj) => {
        if (obj.geometry?.dispose) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          m.map?.dispose?.();
          m.normalMap?.dispose?.();
          m.roughnessMap?.dispose?.();
          m.aoMap?.dispose?.();
          m.emissiveMap?.dispose?.();
          m.dispose?.();
        }
      });
    }
  } catch (_) {}
}

/**
 * Loads and normalizes a .GLB / .glTF asset into a KIZUNA-ready 3D bundle.
 */
export async function loadAsciiGlbAsset(source, options = {}) {
  const buf = await resolveGlbArrayBuffer(source);
  const gltf = await _gltfLoader.parseAsync(buf, '');
  const norm = normalizeGlbGroupGroundAnchor(gltf.scene, options);
  const anim = bindGlbAnimationActions(norm.rootGroup, gltf.animations);

  return {
    ...norm,
    animations: anim.clips,
    mixer: anim.mixer,
    actionsBySlot: anim.actionsBySlot,
    playSlot: anim.playSlot,
    step: (dt = 1 / 60, slotName = null) => {
      if (slotName) anim.playSlot(slotName);
      stepGlbAnimationMixer(anim.mixer, dt);
    },
    dispose: () => disposeAsciiGlbAsset({ rootGroup: norm.rootGroup, mixer: anim.mixer }),
  };
}

/**
 * Loads a single Three.js Texture from a URL / Blob / DataURL with RepeatWrapping.
 */
function loadThreeTexture(url, colorSpace, repeatX, repeatY) {
  return new Promise((resolve, reject) => {
    if (!url) {
      resolve(null);
      return;
    }
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err || new Error(`Failed to load texture ${url}`)),
    );
  });
}

function makeDataTextureFromRgba(rgba, width, height, repeatX, repeatY) {
  const tex = new THREE.DataTexture(new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength), width, height, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Loads a Custom PBR Texture Set (Diffuse + optional Normal / Roughness / AO).
 * When only Diffuse is supplied in the browser, automatically derives a seamless
 * Sobel normalMap + roughnessMap + aoMap so directional chiaroscuro bevels pop.
 */
export async function loadCustomPbrTextureSet(opts = {}) {
  const repeatX = Math.max(1, Number(opts.repeatX) || 1);
  const repeatY = Math.max(1, Number(opts.repeatY) || 1);

  const [map, normalMapExplicit, roughnessMapExplicit, aoMapExplicit] = await Promise.all([
    loadThreeTexture(opts.diffuseUrl, THREE.SRGBColorSpace, repeatX, repeatY),
    loadThreeTexture(opts.normalUrl, THREE.NoColorSpace, repeatX, repeatY),
    loadThreeTexture(opts.roughnessUrl, THREE.NoColorSpace, repeatX, repeatY),
    loadThreeTexture(opts.aoUrl, THREE.NoColorSpace, repeatX, repeatY),
  ]);

  let normalMap = normalMapExplicit;
  let roughnessMap = roughnessMapExplicit;
  let aoMap = aoMapExplicit;

  // Auto-derive seamless Sobel normal/roughness/AO maps when only Diffuse is dropped
  if (map && (!normalMap || !roughnessMap || !aoMap) && typeof document !== 'undefined' && map.image) {
    const srcImg = map.image;
    const sampleW = Math.min(512, Math.max(32, srcImg.naturalWidth || srcImg.width || 256));
    const sampleH = Math.min(512, Math.max(32, srcImg.naturalHeight || srcImg.height || 256));
    const offscreen = document.createElement('canvas');
    offscreen.width = sampleW;
    offscreen.height = sampleH;
    const ctx2d = offscreen.getContext('2d');
    if (ctx2d) {
      ctx2d.drawImage(srcImg, 0, 0, sampleW, sampleH);
      const px = ctx2d.getImageData(0, 0, sampleW, sampleH).data;
      const derived = deriveSobelNormalAndRoughnessRgba(px, sampleW, sampleH, opts.normalStrength || 2.4);
      if (!normalMap) normalMap = makeDataTextureFromRgba(derived.normalRgba, sampleW, sampleH, repeatX, repeatY);
      if (!roughnessMap) roughnessMap = makeDataTextureFromRgba(derived.roughnessRgba, sampleW, sampleH, repeatX, repeatY);
      if (!aoMap) aoMap = makeDataTextureFromRgba(derived.aoRgba, sampleW, sampleH, repeatX, repeatY);
    }
  }

  return {
    map,
    normalMap,
    roughnessMap,
    aoMap,
    dispose() {
      map?.dispose?.();
      normalMap?.dispose?.();
      roughnessMap?.dispose?.();
      aoMap?.dispose?.();
    },
  };
}

export function clearGlbAssetCache() {
  _bufferCache.clear();
}
