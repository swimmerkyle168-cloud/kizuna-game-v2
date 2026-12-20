/**
 * KIZUNA Shared Radial Wavefront Animation Grammar
 * Schema: 1.0.0-radial-grammar
 *
 * Canonical 6-stage lifecycle for Nova / radial burst effects across player
 * signatures and boss Novas:
 *   FORMATION -> COMPRESSION -> RELEASE -> EXPANDING_WAVEFRONT -> CONTACT -> DISSIPATION
 *
 * Purely visual & deterministic (zero hurtbox mutation, zero ctx.filter,
 * zero shadowBlur, zero per-frame radial gradients). Each material retains
 * distinct glyphs, easing, thickness, and residue behavior so a Frost Nova
 * never reads like a recolored Lightning Nova.
 */

export const RADIAL_WAVEFRONT_SCHEMA_VERSION = '1.0.0-radial-grammar';

export const RADIAL_WAVEFRONT_PHASES = Object.freeze([
  'FORMATION',
  'COMPRESSION',
  'RELEASE',
  'EXPANDING_WAVEFRONT',
  'CONTACT',
  'DISSIPATION',
]);

export const RADIAL_MATERIAL_PROFILES = Object.freeze({
  lightning: Object.freeze({
    element: 'lightning',
    primaryHex: '#facc15',
    coreHex: '#fefce8',
    trailHex: '#38bdf8',
    glyphs: Object.freeze(['~', '/', '\\', '^', '*']),
    ringThickness: 2.2,
    spokeCount: 16,
    jaggedness: 0.14,
    compressionRatio: 0.16,
    releaseT: 0.14,
    expandEndT: 0.72,
    easing: 'snap_out',
    defaultMaxRadius: 220,
    defaultDurationFrames: 34,
    audioCue: 'nova_lightning_snap',
    description: 'High-voltage jagged arc burst with fast snap release and crisp high-frequency decay.',
  }),
  ice: Object.freeze({
    element: 'ice',
    primaryHex: '#38bdf8',
    coreHex: '#f0f9ff',
    trailHex: '#0284c7',
    glyphs: Object.freeze(['*', '+', '◇', 'x', '.']),
    ringThickness: 3.4,
    spokeCount: 12,
    jaggedness: 0.04,
    compressionRatio: 0.22,
    releaseT: 0.20,
    expandEndT: 0.78,
    easing: 'crystal_step',
    defaultMaxRadius: 210,
    defaultDurationFrames: 42,
    audioCue: 'nova_frost_shatter',
    description: 'Faceted crystalline ring with deliberate freeze compression and lingering rime shards.',
  }),
  fire: Object.freeze({
    element: 'fire',
    primaryHex: '#f97316',
    coreHex: '#ffedd5',
    trailHex: '#dc2626',
    glyphs: Object.freeze(['^', '*', '≈', '#', '.']),
    ringThickness: 4.0,
    spokeCount: 14,
    jaggedness: 0.09,
    compressionRatio: 0.18,
    releaseT: 0.18,
    expandEndT: 0.80,
    easing: 'surge_out',
    defaultMaxRadius: 225,
    defaultDurationFrames: 40,
    audioCue: 'nova_fire_eruption',
    description: 'Buoyant roaring ember tongues expanding outward with billowing thermal ash fade.',
  }),
  void: Object.freeze({
    element: 'void',
    primaryHex: '#c084fc',
    coreHex: '#faf5ff',
    trailHex: '#581c87',
    glyphs: Object.freeze(['o', '·', '@', '~', ':']),
    ringThickness: 3.6,
    spokeCount: 12,
    jaggedness: 0.06,
    compressionRatio: 0.34,
    releaseT: 0.26,
    expandEndT: 0.76,
    easing: 'implode_pop',
    defaultMaxRadius: 215,
    defaultDurationFrames: 44,
    audioCue: 'nova_void_collapse',
    description: 'Deep inward gravity pull before sharp event-horizon inversion and dark ripple fade.',
  }),
  poison: Object.freeze({
    element: 'poison',
    primaryHex: '#4ade80',
    coreHex: '#ecfdf5',
    trailHex: '#166534',
    glyphs: Object.freeze(['o', '°', '~', ':', '.']),
    ringThickness: 4.4,
    spokeCount: 10,
    jaggedness: 0.11,
    compressionRatio: 0.20,
    releaseT: 0.22,
    expandEndT: 0.84,
    easing: 'creep_out',
    defaultMaxRadius: 205,
    defaultDurationFrames: 48,
    audioCue: 'nova_poison_rupture',
    description: 'Thick bubbling venom tide with creeping wave crests and slow toxic dispersion.',
  }),
  physical: Object.freeze({
    element: 'physical',
    primaryHex: '#e2e8f0',
    coreHex: '#ffffff',
    trailHex: '#94a3b8',
    glyphs: Object.freeze(['=', '-', '(', ')', ':']),
    ringThickness: 3.2,
    spokeCount: 16,
    jaggedness: 0.02,
    compressionRatio: 0.12,
    releaseT: 0.16,
    expandEndT: 0.74,
    easing: 'heavy_decel',
    defaultMaxRadius: 200,
    defaultDurationFrames: 36,
    audioCue: 'nova_shockwave_thud',
    description: 'Concentric high-mass pressure shockwave with taut edge and clean deceleration.',
  }),
});

export function resolveRadialMaterialProfile(element = 'physical') {
  const key = String(element || 'physical').toLowerCase();
  if (key === 'frost' || key === 'cryo') return RADIAL_MATERIAL_PROFILES.ice;
  if (key === 'burn' || key === 'solar' || key === 'ember') return RADIAL_MATERIAL_PROFILES.fire;
  if (key === 'shock' || key === 'tempest' || key === 'storm') return RADIAL_MATERIAL_PROFILES.lightning;
  if (key === 'venom' || key === 'acid' || key === 'honey') return RADIAL_MATERIAL_PROFILES.poison;
  if (key === 'eclipse' || key === 'shadow' || key === 'arcane') return RADIAL_MATERIAL_PROFILES.void;
  return RADIAL_MATERIAL_PROFILES[key] || RADIAL_MATERIAL_PROFILES.physical;
}

function easeWavefrontRadius(u, easing) {
  const t = Math.max(0, Math.min(1, u));
  switch (easing) {
    case 'snap_out':      return 1 - Math.pow(1 - t, 3.4);
    case 'crystal_step':  return Math.min(1, (1 - Math.pow(1 - t, 2.2)) * 0.94 + Math.sin(t * Math.PI * 3) * 0.03 * (1 - t) + 0.06 * t);
    case 'surge_out':     return 1 - Math.pow(1 - t, 2.6);
    case 'implode_pop':   return t < 0.18 ? (t / 0.18) * 0.22 : 0.22 + (1 - Math.pow(1 - (t - 0.18) / 0.82, 2.8)) * 0.78;
    case 'creep_out':     return t * (1.35 - 0.35 * t);
    case 'heavy_decel':
    default:              return 1 - Math.pow(1 - t, 2.9);
  }
}

/**
 * Evaluates a radial wavefront strictly from normalized time without side effects.
 */
export function evaluateRadialWavefrontState(event, ageFrames = 0) {
  const profile = resolveRadialMaterialProfile(event?.element);
  const maxRadius = Math.max(24, Number(event?.maxRadius) || profile.defaultMaxRadius);
  const durationFrames = Math.max(8, Number(event?.durationFrames) || profile.defaultDurationFrames);
  const t = Math.max(0, Math.min(1, ageFrames / durationFrames));

  let phase = 'DISSIPATION';
  let radius = maxRadius;
  let alpha = 0;
  let ringWidth = profile.ringThickness;

  if (t < profile.releaseT * 0.55) {
    phase = 'FORMATION';
    const u = t / (profile.releaseT * 0.55);
    radius = maxRadius * (0.08 + profile.compressionRatio * 0.65 * (1 - u * 0.25));
    alpha = 0.25 + u * 0.55;
    ringWidth = profile.ringThickness * (0.85 + u * 0.55);
  } else if (t < profile.releaseT * 0.9) {
    phase = 'COMPRESSION';
    const u = (t - profile.releaseT * 0.55) / (profile.releaseT * 0.35);
    radius = maxRadius * Math.max(0.05, profile.compressionRatio * (1 - u * 0.62));
    alpha = 0.80 + u * 0.18;
    ringWidth = profile.ringThickness * (1.4 + u * 0.9);
  } else if (t < profile.releaseT) {
    phase = 'RELEASE';
    radius = maxRadius * 0.14;
    alpha = 1.0;
    ringWidth = profile.ringThickness * 2.2;
  } else if (t < profile.expandEndT) {
    phase = 'EXPANDING_WAVEFRONT';
    const u = (t - profile.releaseT) / Math.max(0.01, profile.expandEndT - profile.releaseT);
    radius = maxRadius * (0.14 + 0.86 * easeWavefrontRadius(u, profile.easing));
    alpha = 0.96 - u * 0.28;
    ringWidth = profile.ringThickness * (1.6 - u * 0.55);
  } else if (t < profile.expandEndT + 0.10) {
    phase = 'CONTACT';
    radius = maxRadius;
    alpha = 0.66;
    ringWidth = profile.ringThickness * 1.1;
  } else {
    phase = 'DISSIPATION';
    const u = (t - (profile.expandEndT + 0.10)) / Math.max(0.01, 1 - (profile.expandEndT + 0.10));
    radius = maxRadius * (1 + u * 0.04);
    alpha = Math.max(0, 0.58 * (1 - u));
    ringWidth = Math.max(0.8, profile.ringThickness * (1 - u * 0.65));
  }

  return {
    schemaVersion: RADIAL_WAVEFRONT_SCHEMA_VERSION,
    element: profile.element,
    phase,
    t,
    radius,
    maxRadius,
    alpha,
    ringWidth,
    profile,
    done: ageFrames >= durationFrames,
  };
}

/**
 * Queues a lightweight pure-visual wavefront event on state (capped at 16 active).
 */
export function spawnRadialWavefront(state, opts = {}) {
  if (!state) return null;
  if (!Array.isArray(state.radialWavefronts)) state.radialWavefronts = [];
  const profile = resolveRadialMaterialProfile(opts.element);
  const evt = {
    schemaVersion: RADIAL_WAVEFRONT_SCHEMA_VERSION,
    owner: opts.owner === 'boss' ? 'boss' : 'player',
    element: profile.element,
    x: Number.isFinite(opts.x) ? opts.x : 0,
    y: Number.isFinite(opts.y) ? opts.y : 0,
    maxRadius: Math.max(24, Number.isFinite(opts.maxRadius) ? opts.maxRadius : profile.defaultMaxRadius),
    startTick: Number.isFinite(state.tick) ? state.tick : 0,
    durationFrames: Math.max(8, Number.isFinite(opts.durationFrames) ? opts.durationFrames : profile.defaultDurationFrames),
    label: String(opts.label || `${profile.element}_nova`).slice(0, 48),
  };
  if (state.radialWavefronts.length >= 16) state.radialWavefronts.shift();
  state.radialWavefronts.push(evt);
  return evt;
}

/**
 * Draws a crisp ASCII-styled expanding wavefront using Canvas2D primitives only
 * (zero ctx.filter, zero shadowBlur, zero per-frame radial gradients).
 */
export function drawRadialWavefront(ctx, evt, currentTick, effectCullLevel = 0) {
  if (!ctx || !evt) return false;
  const age = Math.max(0, currentTick - (evt.startTick || 0));
  const evalState = evaluateRadialWavefrontState(evt, age);
  if (evalState.done || evalState.alpha <= 0.01) return false;

  const { profile, radius, alpha, ringWidth, phase, t } = evalState;
  const isHostile = evt.owner === 'boss';
  const strokeHex = isHostile ? (evt.colorHex || profile.primaryHex) : profile.primaryHex;
  const glyphStep = effectCullLevel >= 2 ? 2 : 1;

  ctx.save();
  ctx.translate(evt.x, evt.y);

  // Subtle dashed outer max-range ring during formation/compression for instant range readability
  if (phase === 'FORMATION' || phase === 'COMPRESSION' || phase === 'RELEASE') {
    ctx.globalAlpha = alpha * 0.28;
    ctx.strokeStyle = strokeHex;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, evalState.maxRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Primary expanding ring with material-distinct contour
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = strokeHex;
  ctx.lineWidth = ringWidth;
  ctx.beginPath();
  const segs = 24;
  for (let i = 0; i <= segs; i++) {
    const ang = (Math.PI * 2 * i) / segs;
    const jitter = profile.jaggedness > 0
      ? Math.sin(ang * 5 + t * 18) * radius * profile.jaggedness * (phase === 'DISSIPATION' ? 0.5 : 1)
      : 0;
    const rr = Math.max(4, radius + jitter);
    const px = Math.cos(ang) * rr;
    const py = Math.sin(ang) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  // Inner trailing material band during active expansion
  if (phase === 'EXPANDING_WAVEFRONT' && radius > 26 && effectCullLevel < 2) {
    ctx.globalAlpha = alpha * 0.42;
    ctx.strokeStyle = profile.coreHex;
    ctx.lineWidth = Math.max(1, ringWidth * 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp ASCII material glyph ring (guarantees Frost != Lightning != Fire != Void != Poison)
  ctx.globalAlpha = Math.min(1, alpha * 0.92);
  ctx.fillStyle = phase === 'RELEASE' ? profile.coreHex : strokeHex;
  ctx.font = '800 12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const count = profile.spokeCount;
  const gLen = profile.glyphs.length;
  for (let i = 0; i < count; i += glyphStep) {
    const ang = (Math.PI * 2 * i) / count + (profile.element === 'void' ? -t * 1.4 : t * 0.45);
    const glyphJitter = profile.jaggedness * 0.65 * Math.cos(i * 2.1 + t * 14);
    const rr = Math.max(6, radius * (1 + glyphJitter));
    const gx = Math.cos(ang) * rr;
    const gy = Math.sin(ang) * rr;
    ctx.fillText(profile.glyphs[(i + Math.floor(age * 0.25)) % gLen], gx, gy);
  }

  ctx.restore();
  return true;
}

export function renderActiveRadialWavefronts(ctx, state, effectCullLevel = 0) {
  const list = state?.radialWavefronts;
  if (!Array.isArray(list) || !list.length) return 0;
  let drawn = 0;
  const tick = Number.isFinite(state.tick) ? state.tick : 0;
  for (let i = list.length - 1; i >= 0; i--) {
    const alive = drawRadialWavefront(ctx, list[i], tick, effectCullLevel);
    if (!alive) list.splice(i, 1);
    else drawn++;
  }
  return drawn;
}
