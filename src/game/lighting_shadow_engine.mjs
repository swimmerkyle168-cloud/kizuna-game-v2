/**
 * KIZUNA — Canonical Source-Driven Lighting, 2.5D Light Probe Grid & Hybrid Shadow Engine
 *
 * Synthesizes verified weak-GPU engineering practices from:
 *  - Unreal Engine: STATIC / STATIONARY / MOVABLE mobility tiers + Volumetric 2.5D Light Probe Grid + sourceRadius penumbra
 *  - Godot 4: Separated ambient tint, Point / Directional lights, simplified polygon occluder bitmasks
 *  - Unity URP: Zero 6-face real-time point-light cubemap shadow maps on weak GPUs
 *  - Blender (Cycles / Eevee): Height-reactive Contact Shadows + surface normal material response
 *  - Blizzard (D2R GDC 2022) & id Tech (Doom): Multi-curve irregular torch flicker + precomputed tint lookups
 *
 * Performance Law: ZERO blur shadows, ZERO canvas filter passes, ZERO per-frame gradient allocations.
 */

export const LIGHT_TYPES = Object.freeze({
  FIRE: 'FIRE',
  RUNE: 'RUNE',
  MOON: 'MOON',
  SUN: 'SUN',
  CRYSTAL: 'CRYSTAL',
  PROJECTILE: 'PROJECTILE',
});

export const LIGHT_MOBILITY = Object.freeze({
  STATIC: 'STATIC',
  STATIONARY: 'STATIONARY',
  MOVABLE: 'MOVABLE',
});

export const SHADOW_POLICIES = Object.freeze({
  PREBAKED_OCCLUDER: 'PREBAKED_OCCLUDER',
  PROJECTED_25D: 'PROJECTED_25D',
  CONTACT_ONLY: 'CONTACT_ONLY',
  RADIAL_1D: 'RADIAL_1D',
  NONE: 'NONE',
});

export const MATERIAL_RESPONSE_PROFILES = Object.freeze({
  STONE:         Object.freeze({ diffuse: 0.78, spec: 0.08, roughness: 0.88, tintWeight: 0.90, reflectsLights: false }),
  FORGED_METAL:  Object.freeze({ diffuse: 0.62, spec: 0.68, roughness: 0.24, tintWeight: 1.00, reflectsLights: false }),
  ICE_CRYSTAL:   Object.freeze({ diffuse: 0.72, spec: 0.82, roughness: 0.14, tintWeight: 1.15, reflectsLights: false }),
  CLOTH:         Object.freeze({ diffuse: 0.86, spec: 0.05, roughness: 0.92, tintWeight: 0.82, reflectsLights: false }),
  WATER:         Object.freeze({ diffuse: 0.45, spec: 0.90, roughness: 0.06, tintWeight: 1.10, reflectsLights: true }),
  EMISSIVE_RUNE: Object.freeze({ diffuse: 0.92, spec: 0.35, roughness: 0.42, tintWeight: 0.55, reflectsLights: false }),
});

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

function hexToRgb(hex) {
  const s = String(hex || '#ffffff').replace('#', '');
  const full = s.length === 3 ? s.split('').map((c) => c + c).join('') : s.padEnd(6, 'f').slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function normalizeLightDirection(dir) {
  if (!dir || typeof dir !== 'object') return { x: 0, y: 0, z: 1 };
  const dx = Number(dir.x) || 0;
  const dy = Number(dir.y) || 0;
  const dz = Number(dir.z) || 0;
  const len = Math.hypot(dx, dy, dz) || 1;
  return { x: dx / len, y: dy / len, z: dz / len };
}

/**
 * Create a validated canonical LightSource record.
 * Enforces all 16 schema fields required by the Lighting & Shadow Contract.
 */
export function createLightSource(spec = {}) {
  const lightType = LIGHT_TYPES[spec.lightType] || LIGHT_TYPES.FIRE;
  const defaultMobility = lightType === LIGHT_TYPES.PROJECTILE
    ? LIGHT_MOBILITY.MOVABLE
    : (lightType === LIGHT_TYPES.MOON || lightType === LIGHT_TYPES.SUN ? LIGHT_MOBILITY.STATIC : LIGHT_MOBILITY.STATIONARY);
  const defaultShadow = lightType === LIGHT_TYPES.PROJECTILE
    ? SHADOW_POLICIES.NONE
    : (lightType === LIGHT_TYPES.MOON || lightType === LIGHT_TYPES.SUN ? SHADOW_POLICIES.PROJECTED_25D : SHADOW_POLICIES.CONTACT_ONLY);
  const colorHex = String(spec.color || spec.colour || (
    lightType === LIGHT_TYPES.FIRE ? '#f97316'
      : lightType === LIGHT_TYPES.RUNE ? '#38bdf8'
        : lightType === LIGHT_TYPES.MOON ? '#94a3b8'
          : lightType === LIGHT_TYPES.SUN ? '#fde68a'
            : lightType === LIGHT_TYPES.CRYSTAL ? '#67e8f9'
              : '#fb923c'
  ));
  const rgb = Array.isArray(spec.rgb) ? spec.rgb : hexToRgb(colorHex);
  const flickerProfile = String(spec.flickerProfile || (
    lightType === LIGHT_TYPES.FIRE ? 'irregular_ember'
      : lightType === LIGHT_TYPES.RUNE ? 'harmonic_rune'
        : lightType === LIGHT_TYPES.CRYSTAL ? 'pulse_crystal'
          : lightType === LIGHT_TYPES.PROJECTILE ? 'travel_flare'
            : 'steady_directional'
  ));

  return Object.freeze({
    lightId: String(spec.lightId || `${lightType.toLowerCase()}_src`),
    sourceEntity: spec.sourceEntity ? String(spec.sourceEntity) : '',
    sourcePosition: Object.freeze({
      x: Number(spec.sourcePosition?.x ?? spec.x) || 0,
      y: Number(spec.sourcePosition?.y ?? spec.y) || 0,
    }),
    heightZ: Math.max(0, Number(spec.heightZ) || (lightType === LIGHT_TYPES.MOON || lightType === LIGHT_TYPES.SUN ? 420 : 48)),
    lightType,
    mobility: LIGHT_MOBILITY[spec.mobility] || defaultMobility,
    color: colorHex,
    colour: colorHex,
    rgb: Object.freeze([rgb[0], rgb[1], rgb[2]]),
    intensity: Math.max(0, Number(spec.intensity ?? 1.0)),
    radius: Math.max(0, Number(spec.radius ?? (lightType === LIGHT_TYPES.MOON || lightType === LIGHT_TYPES.SUN ? 0 : 180))),
    sourceRadius: Math.max(2, Number(spec.sourceRadius ?? (lightType === LIGHT_TYPES.FIRE ? 14 : 8))),
    direction: Object.freeze(normalizeLightDirection(spec.direction || { x: -0.45, y: 0.72, z: 0.52 })),
    falloff: String(spec.falloff || (lightType === LIGHT_TYPES.MOON || lightType === LIGHT_TYPES.SUN ? 'parallel' : 'smoothstep')),
    flickerProfile,
    shadowPolicy: SHADOW_POLICIES[spec.shadowPolicy] || defaultShadow,
    occluders: Object.freeze(Array.isArray(spec.occluders) ? spec.occluders : []),
    materialResponse: String(spec.materialResponse || 'STONE'),
    phaseSeed: Number(spec.phaseSeed) || 0,
    aspectY: Number(spec.aspectY) > 0 ? Number(spec.aspectY) : 0.54,
    floorSpill: spec.floorSpill ? Object.freeze({ ...spec.floorSpill }) : null,
  });
}

/**
 * Invariant guard: NO light without an identifiable physical source or sky directional vector.
 */
export function validateLightRegistry(lights = []) {
  const errors = [];
  const seen = new Set();
  for (const l of lights) {
    if (!l?.lightId) errors.push('light_missing_id');
    else if (seen.has(l.lightId)) errors.push(`duplicate_light_id:${l.lightId}`);
    else seen.add(l.lightId);

    const isSkyDirectional = l?.lightType === LIGHT_TYPES.MOON || l?.lightType === LIGHT_TYPES.SUN;
    if (!l?.sourceEntity && !isSkyDirectional) {
      errors.push(`orphan_light_no_source:${l?.lightId || 'unknown'}`);
    }
    if (l?.lightType === LIGHT_TYPES.PROJECTILE && l?.shadowPolicy === SHADOW_POLICIES.RADIAL_1D) {
      errors.push(`projectile_disallowed_shadow_policy:${l.lightId}`);
    }
    if (l?.mobility === LIGHT_MOBILITY.MOVABLE && l?.shadowPolicy === SHADOW_POLICIES.PREBAKED_OCCLUDER) {
      errors.push(`movable_light_cannot_use_prebaked_shadow:${l.lightId}`);
    }
  }
  return { ok: errors.length === 0, count: lights.length, errors };
}

/**
 * Calm, natural breathing fire flicker (organic multi-octave swell + gentle ember lift).
 * Visually unmistakable from smooth harmonic rune breathing, with zero frantic strobing.
 */
export function evaluateFireFlicker(tick = 0, seed = 0) {
  const t = Number(tick) * 0.032 + Number(seed) * 1.91;
  const breath = Math.sin(t * 1.0) * 0.11 + Math.sin(t * 1.83 + 0.7) * 0.055;
  const lilt = Math.sin(t * 3.05 + seed * 2.4) * Math.cos(t * 2.1) * 0.028;
  const ember = Math.max(0, Math.sin(t * 4.1 + seed * 3.7) - 0.84) * 0.42;
  return Math.max(0.78, Math.min(1.22, 1.0 + breath + lilt + ember));
}

/**
 * Slow harmonic arcane portal/rune breathing pulse (~5.8s inhale-exhale at 60 FPS).
 */
export function evaluateRunePulse(tick = 0, seed = 0) {
  const t = Number(tick) * 0.018 + Number(seed) * 2.1;
  return 0.78 + Math.sin(t) * 0.20;
}

/**
 * Gentle faceted arch-rune shimmer breath (~4.7s cycle at 60 FPS).
 */
export function evaluateCrystalShimmer(tick = 0, seed = 0) {
  const t = Number(tick) * 0.022 + Number(seed) * 1.4;
  return 0.84 + Math.pow((Math.sin(t) + 1) * 0.5, 2.2) * 0.20;
}

export function evaluateLightModulation(light, tick = 0, animScale = 1) {
  if (!light || animScale <= 0) return 1.0;
  const p = light.flickerProfile;
  let mod = 1.0;
  if (p === 'irregular_ember') mod = evaluateFireFlicker(tick, light.phaseSeed);
  else if (p === 'harmonic_rune') mod = evaluateRunePulse(tick, light.phaseSeed);
  else if (p === 'pulse_crystal') mod = evaluateCrystalShimmer(tick, light.phaseSeed);
  else if (p === 'travel_flare') mod = 0.90 + Math.sin(tick * 0.35 + light.phaseSeed) * 0.14;
  return 1.0 + (mod - 1.0) * clamp01(animScale);
}

/**
 * Evaluate irradiance contribution of a single LightSource at world point (px, py, pz).
 */
export function evaluateLightContribution(light, px, py, pz = 0, tick = 0, materialName = 'STONE', animScale = 1) {
  const mat = MATERIAL_RESPONSE_PROFILES[materialName] || MATERIAL_RESPONSE_PROFILES.STONE;
  const mod = evaluateLightModulation(light, tick, animScale);

  if (light.lightType === LIGHT_TYPES.MOON || light.lightType === LIGHT_TYPES.SUN || light.falloff === 'parallel') {
    const val = light.intensity * mod * mat.diffuse * mat.tintWeight;
    return {
      r: light.rgb[0] * val,
      g: light.rgb[1] * val,
      b: light.rgb[2] * val,
      strength: val,
    };
  }

  const dx = px - light.sourcePosition.x;
  const dy = py - light.sourcePosition.y;
  const dz = (pz - light.heightZ) * 0.45;
  const dist = Math.hypot(dx, dy, dz);
  const rad = Math.max(1, light.radius);
  if (dist >= rad) return { r: 0, g: 0, b: 0, strength: 0 };

  const u = 1 - dist / rad;
  const atten = light.falloff === 'inverse_square'
    ? (u * u) / (1 + (dist / (rad * 0.45)) ** 2)
    : (u * u * (3 - 2 * u)); // smoothstep
  const val = atten * light.intensity * mod * mat.diffuse * mat.tintWeight;
  return {
    r: light.rgb[0] * val,
    g: light.rgb[1] * val,
    b: light.rgb[2] * val,
    strength: val,
  };
}

/**
 * Unreal-inspired 2.5D Light Probe Grid baked during the 3–5s Load/Bake screen.
 * Movable entities (Happi, mobs, bosses) sample this in O(1) bilinear lookup.
 */
export function bakeLightProbeGrid(sceneW, sceneH, lights = [], cols = 16, rows = 10, ambientRgb = [18, 22, 34]) {
  const c = Math.max(4, Math.floor(cols));
  const r = Math.max(4, Math.floor(rows));
  const probes = new Float32Array(c * r * 3);
  const staticLights = lights.filter((l) => l.mobility !== LIGHT_MOBILITY.MOVABLE);
  for (let row = 0; row < r; row++) {
    const py = ((row + 0.5) / r) * sceneH;
    for (let col = 0; col < c; col++) {
      const px = ((col + 0.5) / c) * sceneW;
      let rr = ambientRgb[0];
      let gg = ambientRgb[1];
      let bb = ambientRgb[2];
      for (const l of staticLights) {
        const contrib = evaluateLightContribution(l, px, py, 24, 0, 'STONE', 0);
        rr += contrib.r;
        gg += contrib.g;
        bb += contrib.b;
      }
      const idx = (row * c + col) * 3;
      probes[idx] = Math.min(255, rr);
      probes[idx + 1] = Math.min(255, gg);
      probes[idx + 2] = Math.min(255, bb);
    }
  }
  return {
    sceneW,
    sceneH,
    cols: c,
    rows: r,
    ambientRgb: [ambientRgb[0], ambientRgb[1], ambientRgb[2]],
    probes,
  };
}

/**
 * Fast O(1) bilinear Light Probe sample for grounding Happi, bosses, and props.
 */
export function sampleLightProbe(grid, x, y) {
  if (!grid?.probes) return { r: 28, g: 32, b: 46, lum: 0.14 };
  const fx = clamp01(x / Math.max(1, grid.sceneW)) * (grid.cols - 1);
  const fy = clamp01(y / Math.max(1, grid.sceneH)) * (grid.rows - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(grid.cols - 1, x0 + 1);
  const y1 = Math.min(grid.rows - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const p00 = (y0 * grid.cols + x0) * 3;
  const p10 = (y0 * grid.cols + x1) * 3;
  const p01 = (y1 * grid.cols + x0) * 3;
  const p11 = (y1 * grid.cols + x1) * 3;
  const P = grid.probes;

  const bilerp = (ch) => {
    const top = P[p00 + ch] * (1 - tx) + P[p10 + ch] * tx;
    const bot = P[p01 + ch] * (1 - tx) + P[p11 + ch] * tx;
    return top * (1 - ty) + bot * ty;
  };
  const r = bilerp(0);
  const g = bilerp(1);
  const b = bilerp(2);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return { r, g, b, lum };
}

/**
 * Compute authoritative 2.5D projected shadow + contact ellipse for an entity
 * strictly from active LightSource positions/directions and entity heightZ.
 * Invariant: moving a light source reverses/rotates the shadow immediately!
 */
export function computeProjectedShadow25D(entity, lights = [], tick = 0, animScale = 1) {
  const ex = Number(entity?.x) || 0;
  const ey = Number(entity?.y) || 0;
  const ez = Math.max(0, Number(entity?.heightZ ?? entity?.z) || 0);
  const baseRadius = Math.max(6, Number(entity?.radius) || 18);
  const entityHeight = Math.max(24, Number(entity?.heightPx) || 72);

  // Pick dominant shadow-casting light influencing this entity
  let bestWeight = 0;
  let bestDirX = 0.42;
  let bestDirY = 0.28;
  let bestPenumbra = 6;
  let bestLightId = null;

  for (const l of lights) {
    if (l.shadowPolicy === SHADOW_POLICIES.NONE) continue;
    const mod = evaluateLightModulation(l, tick, animScale);
    if (l.lightType === LIGHT_TYPES.MOON || l.lightType === LIGHT_TYPES.SUN || l.falloff === 'parallel') {
      const w = l.intensity * mod * 0.75;
      if (w > bestWeight) {
        bestWeight = w;
        // Shadow projects OPPOSITE incoming parallel light direction
        bestDirX = -l.direction.x;
        bestDirY = Math.max(0.18, -l.direction.y * 0.55 + 0.34);
        bestPenumbra = l.lightType === LIGHT_TYPES.SUN ? 3.5 : 6.0;
        bestLightId = l.lightId;
      }
      continue;
    }

    const dx = ex - l.sourcePosition.x;
    const dy = ey - l.sourcePosition.y;
    const dist = Math.hypot(dx, dy);
    if (dist > l.radius || dist < 1) continue;
    const u = 1 - dist / Math.max(1, l.radius);
    const w = u * u * l.intensity * mod * 1.15;
    if (w > bestWeight) {
      bestWeight = w;
      bestDirX = dx / dist;
      bestDirY = (dy / dist) * 0.55 + 0.22;
      // Larger physical light sourceRadius produces wider soft penumbra (Blender/Unreal rule)
      bestPenumbra = Math.min(18, l.sourceRadius * (0.45 + (1 - u) * 0.65));
      bestLightId = l.lightId;
    }
  }

  const lenNorm = Math.hypot(bestDirX, bestDirY) || 1;
  const nx = bestDirX / lenNorm;
  const ny = bestDirY / lenNorm;
  const castLen = Math.min(58, (entityHeight * 0.34 + ez * 0.32) * (0.65 + Math.min(0.65, bestWeight * 0.45)));
  const airborneScale = Math.max(0.45, 1 - ez / 200);

  return {
    lightId: bestLightId,
    contactX: ex,
    contactY: ey,
    contactRx: baseRadius * 0.88 * airborneScale,
    contactRy: baseRadius * 0.32 * airborneScale,
    contactAlpha: Math.max(0.20, Math.min(0.64, 0.56 * airborneScale)),
    castEndX: ex + nx * castLen,
    castEndY: ey + ny * castLen * 0.58,
    castWidth: baseRadius * 1.05 * airborneScale,
    penumbraPx: bestPenumbra,
    castAlpha: Math.max(0.14, Math.min(0.46, 0.18 + bestWeight * 0.24)) * airborneScale,
    shadowDir: { x: nx, y: ny },
  };
}

/**
 * Selective 1D Radial Visibility Polygon for <=2 stationary hero lights against simplified box occluders.
 * Cheap (<0.4ms for 32 rays × 4 occluders) and disabled automatically under low-end/reduced-motion.
 */
export function compute1DRadialVisibilityPolygon(light, occluders = [], rayCount = 32) {
  const ox = light.sourcePosition.x;
  const oy = light.sourcePosition.y;
  const maxR = Math.max(12, light.radius);
  const pts = [];
  for (let i = 0; i < rayCount; i++) {
    const a = (i / rayCount) * Math.PI * 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let bestT = maxR;
    for (const box of occluders) {
      // Slab ray-AABB intersection
      const minX = box.x;
      const maxX = box.x + box.w;
      const minY = box.y;
      const maxY = box.y + box.h;
      const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
      const invY = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;
      const t1 = (minX - ox) * invX;
      const t2 = (maxX - ox) * invX;
      const t3 = (minY - oy) * invY;
      const t4 = (maxY - oy) * invY;
      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));
      if (tmax >= 0 && tmin <= tmax && tmin > 2 && tmin < bestT) {
        bestT = tmin;
      }
    }
    pts.push({ x: ox + dx * bestT, y: oy + dy * bestT, blocked: bestT < maxR - 1 });
  }
  return pts;
}

/**
 * Draw crisp layered concentric light pool on floor (ZERO blur, ZERO per-frame gradients).
 */
export function drawLightPool2D(ctx, light, tick = 0, animScale = 1, occluders = null) {
  if (!ctx || !light || light.lightType === LIGHT_TYPES.MOON || light.lightType === LIGHT_TYPES.SUN) return;
  const mod = evaluateLightModulation(light, tick, animScale);
  const r = light.radius * (0.94 + (mod - 1) * 0.18);
  const [cr, cg, cb] = light.rgb;
  const alphaBase = Math.min(0.28, light.intensity * 0.14 * mod);
  const cx = light.sourcePosition.x;
  const cy = light.sourcePosition.y;

  ctx.save();
  if (light.shadowPolicy === SHADOW_POLICIES.RADIAL_1D && Array.isArray(occluders) && occluders.length > 0 && animScale > 0) {
    const poly = compute1DRadialVisibilityPolygon(light, occluders, 32);
    ctx.beginPath();
    poly.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.clip();
  }
  const aspectY = Number(light.aspectY) > 0 ? light.aspectY : 0.54;
  // 8 smooth flat-alpha stepped concentric bands emulate velvety falloff with zero per-frame gradient allocations
  const bands = [
    { scale: 1.00, mult: 0.08 },
    { scale: 0.86, mult: 0.12 },
    { scale: 0.72, mult: 0.17 },
    { scale: 0.58, mult: 0.24 },
    { scale: 0.45, mult: 0.34 },
    { scale: 0.33, mult: 0.48 },
    { scale: 0.22, mult: 0.68 },
    { scale: 0.12, mult: 0.92 },
  ];
  for (const band of bands) {
    ctx.fillStyle = `rgba(${cr},${cg},${cb},${(alphaBase * band.mult).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * band.scale, r * band.scale * aspectY, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Optional grounded floor spill cast downward onto wet stone/cobblestones directly below/in front of source
  if (light.floorSpill) {
    const sp = light.floorSpill;
    const spScale = 0.95 + (mod - 1) * 0.14;
    const spAlpha = alphaBase * (Number(sp.alphaMult) || 0.7);
    ctx.save();
    for (const band of [
      { scale: 1.00, mult: 0.16 },
      { scale: 0.72, mult: 0.28 },
      { scale: 0.46, mult: 0.44 },
      { scale: 0.24, mult: 0.62 },
    ]) {
      ctx.fillStyle = `rgba(${cr},${cg},${cb},${(spAlpha * band.mult).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.rx * spScale * band.scale, sp.ry * spScale * band.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/**
 * Render height-reactive Contact Shadow + directional 2.5D Cast Shadow from dominant LightSource.
 */
export function drawEntityContactAndCastShadow(ctx, shadow) {
  if (!ctx || !shadow) return;
  ctx.save();
  // Soft outer penumbra stroke/band
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(3, 5, 10, ${(shadow.castAlpha * 0.48).toFixed(3)})`;
  ctx.lineWidth = shadow.castWidth + shadow.penumbraPx * 0.75;
  ctx.beginPath();
  ctx.moveTo(shadow.contactX, shadow.contactY);
  ctx.lineTo(shadow.castEndX, shadow.castEndY);
  ctx.stroke();

  // Core directional cast shadow
  ctx.strokeStyle = `rgba(2, 4, 8, ${shadow.castAlpha.toFixed(3)})`;
  ctx.lineWidth = Math.max(4, shadow.castWidth * 0.78);
  ctx.beginPath();
  ctx.moveTo(shadow.contactX, shadow.contactY);
  ctx.lineTo(shadow.castEndX, shadow.castEndY);
  ctx.stroke();

  // Crisp grounded contact ellipse (eliminates floating sprite look)
  ctx.fillStyle = `rgba(1, 2, 5, ${shadow.contactAlpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(shadow.contactX, shadow.contactY, shadow.contactRx, shadow.contactRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Render physically mirrored water reflection scanlines for active LightSources overhead.
 */
export function drawWaterLightReflection(ctx, poolRect, lights = [], tick = 0, animScale = 1) {
  if (!ctx || !poolRect) return;
  const { x, y, w, h } = poolRect;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const rows = Math.max(8, Math.floor(h / 4));
  for (const l of lights) {
    const isSky = l.lightType === LIGHT_TYPES.MOON || l.lightType === LIGHT_TYPES.SUN;
    const mod = evaluateLightModulation(l, tick, animScale);
    const refX = isSky ? x + w * 0.56 : l.sourcePosition.x;
    if (refX < x - 90 || refX > x + w + 90) continue;
    const [cr, cg, cb] = l.rgb;
    const baseW = isSky ? 42 : Math.max(14, l.sourceRadius * 1.9);
    for (let r = 0; r < rows; r++) {
      const frac = r / Math.max(1, rows - 1);
      const ry = y + frac * h;
      const ripple = animScale > 0
        ? Math.sin(tick * 0.024 * animScale + r * 0.8 + l.phaseSeed) * (2.0 + frac * 4.5)
        : 0;
      const span = baseW * (1.0 - frac * 0.52) * mod;
      const alpha = (isSky ? 0.14 : 0.24) * (1 - frac * 0.65) * mod;
      ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
      ctx.fillRect(refX + ripple - span * 0.5, ry, span, 2.2);
    }
  }
  ctx.restore();
}

/**
 * Sandbox diagnostic overlay visualizing LightSource positions, radii, dominant shadow vectors,
 * simplified occluders, and Light Probe Grid cells.
 */
export function drawLightDiagnosticsOverlay(ctx, lights = [], occluders = [], probeGrid = null, shadows = []) {
  if (!ctx) return;
  ctx.save();
  if (probeGrid?.probes) {
    for (let r = 0; r < probeGrid.rows; r += 2) {
      for (let c = 0; c < probeGrid.cols; c += 2) {
        const px = ((c + 0.5) / probeGrid.cols) * probeGrid.sceneW;
        const py = ((r + 0.5) / probeGrid.rows) * probeGrid.sceneH;
        const s = sampleLightProbe(probeGrid, px, py);
        ctx.fillStyle = `rgb(${s.r | 0},${s.g | 0},${s.b | 0})`;
        ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  }
  for (const box of occluders) {
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
  }
  for (const l of lights) {
    if (l.lightType === LIGHT_TYPES.MOON || l.lightType === LIGHT_TYPES.SUN) continue;
    ctx.strokeStyle = l.color;
    ctx.globalAlpha = 0.5;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(l.sourcePosition.x, l.sourcePosition.y, l.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = l.color;
    ctx.beginPath(); ctx.arc(l.sourcePosition.x, l.sourcePosition.y, 4.5, 0, Math.PI * 2); ctx.fill();
    const shortLbl = String(l.lightId || '')
      .replace('courtyard_crystal_l', 'CRYS-L')
      .replace('courtyard_crystal_r', 'CRYS-R')
      .replace('brazier_left', 'FIRE-L')
      .replace('brazier_right', 'FIRE-R')
      .replace('rune_seal_dais', 'RUNE');
    ctx.font = '700 8.5px "JetBrains Mono", monospace';
    const isLeft = shortLbl.endsWith('-L');
    const isRune = shortLbl === 'RUNE';
    ctx.textAlign = isRune ? 'center' : (isLeft ? 'right' : 'left');
    const lx = isRune ? l.sourcePosition.x : (isLeft ? l.sourcePosition.x - 8 : l.sourcePosition.x + 8);
    const ly = isRune ? l.sourcePosition.y + 16 : (shortLbl.startsWith('CRYS') ? l.sourcePosition.y - 10 : l.sourcePosition.y + 3);
    ctx.fillStyle = 'rgba(4, 6, 12, 0.78)';
    ctx.fillRect(lx + (ctx.textAlign === 'right' ? -44 : (ctx.textAlign === 'center' ? -18 : -2)), ly - 8, ctx.textAlign === 'center' ? 36 : 46, 11);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(shortLbl, lx, ly);
  }
  for (const sh of shadows) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sh.contactX, sh.contactY);
    ctx.lineTo(sh.castEndX, sh.castEndY);
    ctx.stroke();
  }
  ctx.restore();
}
