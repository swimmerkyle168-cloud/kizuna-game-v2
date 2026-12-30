/**
 * KIZUNA / Anvil2D — Scene Introspection & Visual Audit Bridge (Blender-MCP Pattern)
 *
 * Adapted from the core scene-inspection architecture of `mcp-for-blender`:
 *   - `inspectThreeScene`      (`get_scene_info` equivalent): structured hierarchy, bounds, lights, material-bank histogram, specular blowout risk detector
 *   - `getSceneObjectInfo`     (`get_object_info` equivalent): exact transform, vertex count, material bank & nearest light contributors
 *   - `auditAsciiCanvasVisualQuality`: pure pixel-level visual QA measuring solid-material glyph fill ratio (black-gap detector),
 *      specular blowout %, player back luminance around the hero anchor, and material chroma diversity
 *   - `createSceneIntrospectionBridge`: attaches live on-demand `window.__KIZUNA_SCENE_MCP__` with zero hot-loop cost
 */

import { MATERIAL_FAMILY_BANKS_15 } from './webgl_ascii_shader.mjs';

function round3(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : 0;
}

function colorToHexAndLuma(color) {
  if (!color) return { hex: '#000000', luma: 0 };
  const r = Math.max(0, Math.min(1, Number(color.r) || 0));
  const g = Math.max(0, Math.min(1, Number(color.g) || 0));
  const b = Math.max(0, Math.min(1, Number(color.b) || 0));
  const toHex = (c) => Math.round(c * 255).toString(16).padStart(2, '0');
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return { hex: `#${toHex(r)}${toHex(g)}${toHex(b)}`, luma: round3(luma) };
}

function resolveMaterialFamilyName(matId) {
  const idx = Math.max(0, Math.min(MATERIAL_FAMILY_BANKS_15.length - 1, Math.round(Number(matId) || 0)));
  return MATERIAL_FAMILY_BANKS_15[idx]?.family || `BANK_${idx}`;
}

function extractMaterials(mat) {
  if (!mat) return [];
  return Array.isArray(mat) ? mat.filter(Boolean) : [mat];
}

function estimateGeometryTriangles(geo) {
  if (!geo) return 0;
  if (geo.index && Number.isFinite(geo.index.count)) {
    return Math.floor(geo.index.count / 3);
  }
  const pos = geo.attributes?.position;
  if (pos && Number.isFinite(pos.count)) {
    return Math.floor(pos.count / 3);
  }
  return 0;
}

/**
 * Pure structured inspection of a Three.js scene (Blender-MCP `get_scene_info` pattern).
 * Safe in both browser and Node.js tests (zero DOM or WebGL dependency).
 */
export function inspectThreeScene(scene, opts = {}) {
  const limit = Math.max(1, Math.min(250, Number(opts.limit) || 40));
  const query = typeof opts.query === 'string' ? opts.query.trim().toLowerCase() : '';

  const bankCounts = {};
  for (let i = 0; i < MATERIAL_FAMILY_BANKS_15.length; i++) {
    bankCounts[MATERIAL_FAMILY_BANKS_15[i].family] = 0;
  }

  const lights = [];
  const hotMaterialRisks = [];
  const objects = [];
  let meshCount = 0;
  let visibleMeshCount = 0;
  let groupCount = 0;
  let triangleEstimate = 0;

  if (!scene || typeof scene.traverse !== 'function') {
    return {
      ok: false,
      reason: 'scene_unavailable',
      meshCount: 0,
      visibleMeshCount: 0,
      groupCount: 0,
      lightCount: 0,
      triangleEstimate: 0,
      materialBankHistogram: bankCounts,
      lights: [],
      hotMaterialRisks: [],
      objects: [],
    };
  }

  let autoIdx = 0;
  scene.traverse((obj) => {
    if (!obj) return;
    const isVis = obj.visible !== false;
    const name = obj.name || `${obj.type || 'Object'}_${autoIdx++}`;

    if (obj.isLight) {
      const col = colorToHexAndLuma(obj.color);
      lights.push({
        name,
        type: obj.type || 'Light',
        visible: isVis,
        colorHex: col.hex,
        intensity: round3(obj.intensity ?? 1),
        distance: round3(obj.distance ?? 0),
        position: obj.position
          ? [round3(obj.position.x), round3(obj.position.y), round3(obj.position.z)]
          : [0, 0, 0],
      });
      return;
    }

    if (obj.isMesh || obj.isInstancedMesh) {
      meshCount++;
      if (isVis) visibleMeshCount++;
      const instCount = obj.isInstancedMesh ? Math.max(1, Number(obj.count) || 1) : 1;
      const tris = estimateGeometryTriangles(obj.geometry) * instCount;
      triangleEstimate += tris;

      const mats = extractMaterials(obj.material);
      const primaryMat = mats[0] || null;
      const matId = Number.isFinite(Number(primaryMat?.userData?.asciiMaterialId))
        ? Number(primaryMat.userData.asciiMaterialId)
        : 0;
      const matFamily = resolveMaterialFamilyName(matId);
      if (isVis) {
        bankCounts[matFamily] = (bankCounts[matFamily] || 0) + instCount;
      }

      const col = colorToHexAndLuma(primaryMat?.color);
      const emissive = colorToHexAndLuma(primaryMat?.emissive);
      const roughness = primaryMat && Number.isFinite(primaryMat.roughness) ? round3(primaryMat.roughness) : 0.72;
      const metalness = primaryMat && Number.isFinite(primaryMat.metalness) ? round3(primaryMat.metalness) : 0.0;
      const emissiveIntensity = primaryMat && Number.isFinite(primaryMat.emissiveIntensity) ? round3(primaryMat.emissiveIntensity) : 0;

      // Specular / emissive blowout detector (catches washed-out white rock / over-bright caps automatically)
      if (isVis && ((roughness < 0.28 && col.luma > 0.72 && matId !== 14) || (emissive.luma * emissiveIntensity > 1.35 && matId !== 9 && matId !== 14))) {
        hotMaterialRisks.push({
          name,
          matFamily,
          colorHex: col.hex,
          roughness,
          emissiveIntensity,
          reason: roughness < 0.28 ? 'low_roughness_high_albedo_specular_risk' : 'high_emissive_blowout_risk',
        });
      }

      if (objects.length < limit && (!query || name.toLowerCase().includes(query) || matFamily.toLowerCase().includes(query))) {
        objects.push({
          name,
          type: obj.type || 'Mesh',
          visible: isVis,
          instances: instCount,
          triangles: tris,
          materialId: matId,
          materialFamily: matFamily,
          colorHex: col.hex,
          roughness,
          metalness,
          position: obj.position
            ? [round3(obj.position.x), round3(obj.position.y), round3(obj.position.z)]
            : [0, 0, 0],
        });
      }
      return;
    }

    if (obj.isGroup) {
      groupCount++;
    }
  });

  const activeMaterialFamilies = Object.entries(bankCounts)
    .filter(([, count]) => count > 0)
    .map(([family, count]) => ({ family, count }))
    .sort((a, b) => b.count - a.count);

  return {
    ok: true,
    meshCount,
    visibleMeshCount,
    groupCount,
    lightCount: lights.length,
    triangleEstimate,
    activeMaterialFamiliesCount: activeMaterialFamilies.length,
    activeMaterialFamilies,
    materialBankHistogram: bankCounts,
    lights,
    hotMaterialRisks,
    objects,
  };
}

/**
 * Inspects a single object in the scene along with its nearest light contributors (`get_object_info`).
 */
export function getSceneObjectInfo(scene, nameQuery) {
  if (!scene || typeof scene.traverse !== 'function' || !nameQuery) {
    return { ok: false, reason: 'object_not_found', object: null };
  }
  const needle = String(nameQuery).trim().toLowerCase();
  let found = null;
  const allLights = [];
  scene.traverse((obj) => {
    if (!obj) return;
    if (obj.isLight && obj.position) {
      allLights.push(obj);
    }
    if (!found && obj.name && obj.name.toLowerCase().includes(needle)) {
      found = obj;
    }
  });
  if (!found) {
    return { ok: false, reason: 'object_not_found', object: null };
  }
  const pos = found.position || { x: 0, y: 0, z: 0 };
  const mats = extractMaterials(found.material);
  const m = mats[0] || null;
  const matId = Number.isFinite(Number(m?.userData?.asciiMaterialId)) ? Number(m.userData.asciiMaterialId) : 0;
  const nearestLights = allLights
    .map((l) => ({
      name: l.name || l.type,
      type: l.type,
      intensity: round3(l.intensity ?? 1),
      colorHex: colorToHexAndLuma(l.color).hex,
      dist: round3(Math.hypot((l.position.x || 0) - (pos.x || 0), (l.position.y || 0) - (pos.y || 0), (l.position.z || 0) - (pos.z || 0))),
    }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3);

  return {
    ok: true,
    object: {
      name: found.name,
      type: found.type,
      visible: found.visible !== false,
      position: [round3(pos.x), round3(pos.y), round3(pos.z)],
      rotation: found.rotation ? [round3(found.rotation.x), round3(found.rotation.y), round3(found.rotation.z)] : [0, 0, 0],
      scale: found.scale ? [round3(found.scale.x), round3(found.scale.y), round3(found.scale.z)] : [1, 1, 1],
      triangles: estimateGeometryTriangles(found.geometry),
      materialId: matId,
      materialFamily: resolveMaterialFamilyName(matId),
      colorHex: colorToHexAndLuma(m?.color).hex,
      roughness: m && Number.isFinite(m.roughness) ? round3(m.roughness) : null,
      metalness: m && Number.isFinite(m.metalness) ? round3(m.metalness) : null,
      nearestLights,
    },
  };
}

/**
 * Pure pixel-level Visual Quality Audit for rendered ASCII frames.
 * Quantifies:
 *   - `solidMaterialFillRatio`: how solid lit ASCII materials read (higher = fewer black gaps inside pillars/stone/jade)
 *   - `specularBlowoutPct`: % of clipped pure-white pixels (> 246 across RGB)
 *   - `playerBackLuma`: average & p75 brightness on Happi's body at `heroAnchor` (catches dark player back!)
 *   - `chromaBuckets`: hue diversity across lit ASCII glyphs
 */
export function auditAsciiCanvasVisualQuality(source, opts = {}) {
  let width = 0;
  let height = 0;
  let data = null;

  if (source && source.data && Number.isFinite(source.width) && Number.isFinite(source.height)) {
    width = Math.max(1, Math.round(source.width));
    height = Math.max(1, Math.round(source.height));
    data = source.data;
  } else if (source && typeof source.getContext === 'function') {
    width = Math.max(1, source.width | 0);
    height = Math.max(1, source.height | 0);
    const ctx2d = source.getContext('2d');
    if (ctx2d && typeof ctx2d.getImageData === 'function') {
      try {
        data = ctx2d.getImageData(0, 0, width, height).data;
      } catch (_) {
        data = null;
      }
    }
  }

  if (!data || width < 4 || height < 4) {
    return {
      ok: false,
      reason: 'pixel_readback_unavailable',
      issues: ['PIXEL_READBACK_UNAVAILABLE'],
    };
  }

  const stride = Math.max(1, Math.round(Number(opts.sampleStride) || 2));
  const x0 = Math.floor(width * 0.22);
  const x1 = Math.floor(width * 0.88);
  const y0 = Math.floor(height * 0.18);
  const y1 = Math.floor(height * 0.88);

  let sampledPixels = 0;
  let litPixels = 0;
  let veryDarkPixels = 0;
  let blowoutPixels = 0;
  let lumaSum = 0;
  const hueBuckets = new Set();

  // Track 12x12 coarse tiles to measure black-gap ratio INSIDE lit material surfaces (excluding intentional dark sky/void)
  const tileSize = Math.max(8, Math.round(Math.min(width, height) / 48));
  const tilesX = Math.max(1, Math.ceil((x1 - x0) / tileSize));
  const tilesY = Math.max(1, Math.ceil((y1 - y0) / tileSize));
  const tileLit = new Uint16Array(tilesX * tilesY);
  const tileTotal = new Uint16Array(tilesX * tilesY);

  for (let y = y0; y < y1; y += stride) {
    const ty = Math.min(tilesY - 1, Math.floor((y - y0) / tileSize));
    for (let x = x0; x < x1; x += stride) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sampledPixels++;
      lumaSum += lum;

      const tx = Math.min(tilesX - 1, Math.floor((x - x0) / tileSize));
      const tIdx = ty * tilesX + tx;
      tileTotal[tIdx]++;

      if (lum >= 22) {
        litPixels++;
        tileLit[tIdx]++;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        if (maxC - minC >= 18) {
          const bucket = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
          hueBuckets.add(bucket);
        }
      } else if (lum < 14) {
        veryDarkPixels++;
      }

      if (r >= 246 && g >= 246 && b >= 246) {
        blowoutPixels++;
      }
    }
  }

  let activeSurfaceTiles = 0;
  let activeSurfaceFillSum = 0;
  for (let i = 0; i < tileTotal.length; i++) {
    if (tileTotal[i] === 0) continue;
    const ratio = tileLit[i] / tileTotal[i];
    // Count tiles belonging to lit architectural/material regions (ignoring deep dark void background)
    if (ratio >= 0.14) {
      activeSurfaceTiles++;
      activeSurfaceFillSum += ratio;
    }
  }

  const solidMaterialFillRatio = activeSurfaceTiles > 0
    ? round3(activeSurfaceFillSum / activeSurfaceTiles)
    : round3(litPixels / Math.max(1, sampledPixels));
  const globalLitRatio = round3(litPixels / Math.max(1, sampledPixels));
  const specularBlowoutPct = round3((blowoutPixels / Math.max(1, sampledPixels)) * 100);
  const meanSceneLuma = round3(lumaSum / Math.max(1, sampledPixels));

  // Sample Hero / Player Back luminance directly around hero screen anchor (feet at u,v; torso/shoulders above)
  const heroU = Number.isFinite(opts.heroAnchor?.u) ? opts.heroAnchor.u : 0.50;
  const heroV = Number.isFinite(opts.heroAnchor?.v) ? opts.heroAnchor.v : 0.65;
  const heroBoxW = Math.max(18, Math.round(width * 0.032));
  const heroBoxH = Math.max(44, Math.round(height * 0.115));
  const hx0 = Math.max(0, Math.round(heroU * width - heroBoxW * 0.5));
  const hx1 = Math.min(width - 1, Math.round(heroU * width + heroBoxW * 0.5));
  const hy0 = Math.max(0, Math.round(heroV * height - heroBoxH));
  const hy1 = Math.min(height - 1, Math.round(heroV * height - heroBoxH * 0.12));

  const heroLumas = [];
  let heroLitSum = 0;
  let heroLitCount = 0;
  for (let y = hy0; y <= hy1; y++) {
    for (let x = hx0; x <= hx1; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.2126 * data[idx] + 0.7152 * data[idx + 1] + 0.0722 * data[idx + 2];
      heroLumas.push(lum);
      if (lum >= 24) {
        heroLitSum += lum;
        heroLitCount++;
      }
    }
  }
  heroLumas.sort((a, b) => a - b);
  const playerBackMeanLitLuma = heroLitCount > 0 ? round3(heroLitSum / heroLitCount) : 0;
  const playerBackP75Luma = heroLumas.length > 0 ? round3(heroLumas[Math.floor(heroLumas.length * 0.75)]) : 0;
  const playerBackFillRatio = round3(heroLitCount / Math.max(1, heroLumas.length));

  const issues = [];
  if (solidMaterialFillRatio < 0.44) {
    issues.push('BLACK_GAPS_TOO_HIGH');
  }
  if (specularBlowoutPct > 1.8) {
    issues.push('SPECULAR_BLOWOUT');
  }
  if (playerBackMeanLitLuma < 56 || playerBackP75Luma < 42) {
    issues.push('PLAYER_BACK_TOO_DARK');
  }
  if (hueBuckets.size < 6) {
    issues.push('LOW_MATERIAL_VARIETY');
  }

  return {
    ok: true,
    resolution: `${width}x${height}`,
    solidMaterialFillRatio,
    globalLitRatio,
    darkGapRatioInLitSurfaces: round3(1 - solidMaterialFillRatio),
    specularBlowoutPct,
    meanSceneLuma,
    chromaBuckets: hueBuckets.size,
    playerBack: {
      anchor: { u: round3(heroU), v: round3(heroV) },
      meanLitLuma: playerBackMeanLitLuma,
      p75Luma: playerBackP75Luma,
      fillRatio: playerBackFillRatio,
      tooDark: playerBackMeanLitLuma < 56 || playerBackP75Luma < 42,
    },
    issues,
  };
}

/**
 * Creates a live on-demand Blender-MCP-style scene introspection & visual QA controller.
 * Never runs inside requestAnimationFrame — zero FPS or GC impact during normal play.
 */
export function createSceneIntrospectionBridge(hooks = {}) {
  const getScene = typeof hooks.getScene === 'function' ? hooks.getScene : () => null;
  const getCamera = typeof hooks.getCamera === 'function' ? hooks.getCamera : () => null;
  const getCanvas = typeof hooks.getCanvas === 'function' ? hooks.getCanvas : () => null;
  const getHeroAnchor = typeof hooks.getHeroAnchor === 'function'
    ? hooks.getHeroAnchor
    : () => (globalThis.__KIZUNA_TITLE_ANCHORS__?.hero || { u: 0.5, v: 0.65 });

  return {
    version: 'KIZUNA_SCENE_MCP_V1',
    getSceneInfo(opts = {}) {
      const info = inspectThreeScene(getScene(), opts);
      const cam = getCamera();
      if (cam && cam.position) {
        info.camera = {
          type: cam.type || 'Camera',
          fov: Number.isFinite(cam.fov) ? round3(cam.fov) : null,
          position: [round3(cam.position.x), round3(cam.position.y), round3(cam.position.z)],
        };
      }
      return info;
    },
    getObjectInfo(nameQuery) {
      return getSceneObjectInfo(getScene(), nameQuery);
    },
    auditVisualQuality(opts = {}) {
      const canvas = opts.canvas || getCanvas() || (typeof document !== 'undefined'
        ? (document.getElementById('title-vista-canvas') || document.querySelector('canvas'))
        : null);
      return auditAsciiCanvasVisualQuality(canvas, {
        ...opts,
        heroAnchor: opts.heroAnchor || getHeroAnchor(),
      });
    },
    getViewportSnapshot(opts = {}) {
      const canvas = opts.canvas || getCanvas() || (typeof document !== 'undefined'
        ? (document.getElementById('title-vista-canvas') || document.querySelector('canvas'))
        : null);
      if (!canvas || typeof canvas.toDataURL !== 'function') {
        return { ok: false, reason: 'canvas_unavailable', dataUrl: null };
      }
      try {
        return {
          ok: true,
          width: canvas.width,
          height: canvas.height,
          dataUrl: canvas.toDataURL('image/png'),
        };
      } catch (err) {
        return { ok: false, reason: err?.message || 'snapshot_failed', dataUrl: null };
      }
    },
  };
}
