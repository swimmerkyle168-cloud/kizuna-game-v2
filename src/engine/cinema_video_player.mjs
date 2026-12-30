/**
 * Anvil2D — Tier 2 Fullscreen Diablo II-Style Cinema / Trailer Player
 *
 * Pure, game-agnostic Layer 1 engine module (ZERO imports from game/shared/forge).
 * Supports 3 seamless playback modes:
 *   1. `playbackType: 'video'` — Fullscreen 2.39:1 / 16:9 pre-rendered MP4/WebM theatrical movie
 *   2. `playbackType: 'storyboard_plates'` — High-resolution non-ASCII illustrated plates with
 *      60fps Ken Burns zoom/pan drift, cross-dissolves, Diablo II high-contrast chiaroscuro vignette,
 *      subtle animated dust/ember film grain, and synced parchment-serif subtitles
 *   3. `playbackType: 'tier1_fallback'` — Instant graceful fallback to Tier 1 in-engine ASCII cutscene
 *      when media is `PENDING_MEDIA`, `PENDING_RENDER`, or missing on disk (zero console errors)
 *
 * Controls & Handoff:
 *   - Ducks game BGM on playback start and guarantees restoration on end/skip/fallback
 *   - Supports `[Space]` pause/resume and `[Enter]`/`[Esc]` skip safety with zero re-entrancy
 *   - Executes clean `flash_cut`, `ascii_dissolve`, or `black_fade` bridge-out into Tier 1 / gameplay
 */

export const CINEMA_MANIFEST_SCHEMA = 'ANVIL2D_CINEMATICS_MANIFEST_V1';
export const CINEMA_SUBTITLES_SCHEMA = 'ANVIL2D_SUBTITLES_V1';

export const CINEMA_PLAYBACK_TYPES = Object.freeze({
  VIDEO: 'video',
  STORYBOARD_PLATES: 'storyboard_plates',
  TIER1_FALLBACK: 'tier1_fallback',
});

export const CINEMA_BRIDGE_TYPES = Object.freeze({
  FLASH_CUT: 'flash_cut',
  ASCII_DISSOLVE: 'ascii_dissolve',
  BLACK_FADE: 'black_fade',
});

export const CINEMA_SLOT_STATUSES = Object.freeze({
  READY: 'READY',
  PENDING_MEDIA: 'PENDING_MEDIA',
  PENDING_RENDER: 'PENDING_RENDER',
});

export const CINEMA_PLAYER_STATES = Object.freeze({
  IDLE: 'IDLE',
  LOADING: 'LOADING',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  BRIDGING_OUT: 'BRIDGING_OUT',
  FALLBACK_TIER1: 'FALLBACK_TIER1',
  COMPLETED: 'COMPLETED',
  SKIPPED: 'SKIPPED',
});

const VALID_PLAYBACK_SET = new Set(Object.values(CINEMA_PLAYBACK_TYPES));
const VALID_BRIDGE_SET = new Set(Object.values(CINEMA_BRIDGE_TYPES));
const VALID_STATUS_SET = new Set(Object.values(CINEMA_SLOT_STATUSES));

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function sanitizeString(v, fallback = '') {
  return typeof v === 'string' ? v.trim() : fallback;
}

/**
 * Normalizes a single high-detail Diablo II-style storyboard plate entry.
 */
export function normalizeCinemaPlate(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const imageSrc = sanitizeString(raw.imageSrc || raw.src);
  if (!imageSrc) return null;
  const durationSec = Math.max(1.2, Number(raw.durationSec) || 6.0);
  const zoomFrom = Number.isFinite(Number(raw.zoomFrom)) ? Math.max(1.0, Math.min(1.6, Number(raw.zoomFrom))) : 1.02;
  const zoomTo = Number.isFinite(Number(raw.zoomTo)) ? Math.max(1.0, Math.min(1.6, Number(raw.zoomTo))) : 1.12;
  const panX = Number.isFinite(Number(raw.panX)) ? Math.max(-120, Math.min(120, Number(raw.panX))) : (index % 2 === 0 ? -18 : 18);
  const panY = Number.isFinite(Number(raw.panY)) ? Math.max(-80, Math.min(80, Number(raw.panY))) : -8;
  const vignetteStrength = Number.isFinite(Number(raw.vignetteStrength))
    ? clamp01(raw.vignetteStrength)
    : 0.78;
  return {
    imageSrc,
    durationSec,
    zoomFrom,
    zoomTo,
    panX,
    panY,
    vignetteStrength,
    audioCue: sanitizeString(raw.audioCue, ''),
    speaker: sanitizeString(raw.speaker, ''),
    subtitle: sanitizeString(raw.subtitle, ''),
  };
}

/**
 * Normalizes and validates a single Tier 2 manifest slot.
 */
export function normalizeCinemaSlot(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const slotId = sanitizeString(raw.slotId);
  if (!slotId) return null;
  const bridgeRaw = sanitizeString(raw.bridgeOutType, CINEMA_BRIDGE_TYPES.BLACK_FADE);
  const statusRaw = sanitizeString(raw.status, CINEMA_SLOT_STATUSES.PENDING_MEDIA).toUpperCase();
  const aspectRaw = sanitizeString(raw.aspectRatio, '2.39:1');

  const rawPlates = Array.isArray(raw.plates) ? raw.plates : [];
  const plates = [];
  for (let i = 0; i < rawPlates.length; i++) {
    const np = normalizeCinemaPlate(rawPlates[i], i);
    if (np) plates.push(np);
  }

  const inlineSubtitles = Array.isArray(raw.subtitles)
    ? parseSubtitleTrack({ cues: raw.subtitles })
    : [];

  const playbackRaw = sanitizeString(raw.playbackType, '').toLowerCase();
  const inferredPlayback = VALID_PLAYBACK_SET.has(playbackRaw)
    ? playbackRaw
    : (plates.length > 0 && !sanitizeString(raw.videoSrc) && !sanitizeString(raw.videoSrcWebm)
      ? CINEMA_PLAYBACK_TYPES.STORYBOARD_PLATES
      : CINEMA_PLAYBACK_TYPES.VIDEO);

  const platesTotalSec = plates.reduce((acc, pl) => acc + pl.durationSec, 0);
  const durationSec = Math.max(1, Number(raw.durationSec) || (platesTotalSec > 0 ? platesTotalSec : 30));

  return {
    slotId,
    cinematicId: sanitizeString(raw.cinematicId, `tier2_${slotId}`),
    title: sanitizeString(raw.title, slotId),
    actLabel: sanitizeString(raw.actLabel, 'CINEMA'),
    playbackType: inferredPlayback,
    videoSrc: sanitizeString(raw.videoSrc, ''),
    videoSrcWebm: sanitizeString(raw.videoSrcWebm, ''),
    posterSrc: sanitizeString(raw.posterSrc, ''),
    plates,
    subtitles: inlineSubtitles,
    subtitlesTrack: sanitizeString(raw.subtitlesTrack, ''),
    durationSec,
    aspectRatio: aspectRaw === '16:9' ? '16:9' : '2.39:1',
    bridgeOutType: VALID_BRIDGE_SET.has(bridgeRaw) ? bridgeRaw : CINEMA_BRIDGE_TYPES.BLACK_FADE,
    status: VALID_STATUS_SET.has(statusRaw) ? statusRaw : CINEMA_SLOT_STATUSES.PENDING_MEDIA,
    fallbackTier1SceneId: sanitizeString(raw.fallbackTier1SceneId, ''),
    galleryUnlockMode: sanitizeString(raw.galleryUnlockMode, 'on_view') === 'always' ? 'always' : 'on_view',
    description: sanitizeString(raw.description, ''),
  };
}

/**
 * Validates and normalizes an entire Tier 2 cinema manifest object.
 */
export function validateCinemaManifest(rawManifest) {
  const errors = [];
  if (!rawManifest || typeof rawManifest !== 'object') {
    return { ok: false, errors: ['Manifest must be a JSON object.'], manifest: null };
  }
  const rawSlots = Array.isArray(rawManifest.slots) ? rawManifest.slots : null;
  if (!rawSlots || rawSlots.length === 0) {
    return { ok: false, errors: ['Manifest must contain a non-empty slots array.'], manifest: null };
  }

  const seenIds = new Set();
  const slots = [];
  for (let i = 0; i < rawSlots.length; i++) {
    const raw = rawSlots[i];
    const slot = normalizeCinemaSlot(raw);
    if (!slot) {
      errors.push(`Slot index ${i} is missing a valid slotId.`);
      continue;
    }
    if (seenIds.has(slot.slotId)) {
      errors.push(`Duplicate slotId "${slot.slotId}".`);
      continue;
    }
    seenIds.add(slot.slotId);
    if (!VALID_BRIDGE_SET.has(raw.bridgeOutType)) {
      errors.push(`Slot "${slot.slotId}" has invalid bridgeOutType "${raw.bridgeOutType}".`);
    }
    if (!VALID_STATUS_SET.has(String(raw.status || '').toUpperCase())) {
      errors.push(`Slot "${slot.slotId}" has invalid status "${raw.status}".`);
    }
    if (raw.playbackType && !VALID_PLAYBACK_SET.has(String(raw.playbackType).toLowerCase())) {
      errors.push(`Slot "${slot.slotId}" has invalid playbackType "${raw.playbackType}".`);
    }
    slots.push(slot);
  }

  return {
    ok: errors.length === 0 && slots.length > 0,
    errors,
    manifest: {
      schemaVersion: sanitizeString(rawManifest.schemaVersion, CINEMA_MANIFEST_SCHEMA),
      aspectDefault: rawManifest.aspectDefault === '16:9' ? '16:9' : '2.39:1',
      deliverySpec: rawManifest.deliverySpec && typeof rawManifest.deliverySpec === 'object'
        ? { ...rawManifest.deliverySpec }
        : null,
      slots,
    },
  };
}

/**
 * Looks up a slot by slotId or cinematicId in a normalized manifest.
 */
export function resolveCinemaSlot(manifest, slotIdOrCinematicId) {
  if (!manifest || !Array.isArray(manifest.slots) || !slotIdOrCinematicId) return null;
  const key = String(slotIdOrCinematicId).trim();
  return manifest.slots.find((s) => s.slotId === key || s.cinematicId === key) || null;
}

/**
 * Lazy-loads the cinema manifest over fetch (or custom loader) with clean fallback.
 */
export async function loadCinemaManifest(manifestUrl = '/assets/cinematics/cinematics_manifest.json', opts = {}) {
  const fetcher = typeof opts.fetchImpl === 'function'
    ? opts.fetchImpl
    : (typeof fetch === 'function' ? fetch : null);
  if (!fetcher) {
    return { ok: false, manifest: null, errors: ['No fetch implementation available.'] };
  }
  try {
    const res = await fetcher(manifestUrl, { cache: 'no-cache' });
    if (!res || !res.ok) {
      return { ok: false, manifest: null, errors: [`HTTP ${res?.status || 'ERR'} loading ${manifestUrl}`] };
    }
    const raw = await res.json();
    return validateCinemaManifest(raw);
  } catch (err) {
    return {
      ok: false,
      manifest: null,
      errors: [err?.message || 'Failed to fetch cinema manifest.'],
    };
  }
}

/**
 * Parses and sorts a JSON subtitle track ({ cues: [{ startSec, endSec, speaker, text }] } or raw cue array).
 */
export function parseSubtitleTrack(rawTrack) {
  const rawCues = Array.isArray(rawTrack)
    ? rawTrack
    : (rawTrack && typeof rawTrack === 'object' && Array.isArray(rawTrack.cues) ? rawTrack.cues : null);
  if (!rawCues) return [];
  const clean = [];
  for (let i = 0; i < rawCues.length; i++) {
    const c = rawCues[i];
    if (!c || typeof c !== 'object') continue;
    const startSec = Number(c.startSec);
    const endSec = Number(c.endSec);
    const text = sanitizeString(c.text);
    if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec || !text) continue;
    clean.push({
      startSec: Math.max(0, startSec),
      endSec: Math.max(startSec + 0.1, endSec),
      speaker: sanitizeString(c.speaker),
      text,
    });
  }
  clean.sort((a, b) => a.startSec - b.startSec);
  return clean;
}

/**
 * Resolves the active subtitle cue at a given playback timestamp in seconds.
 */
export function resolveActiveSubtitleCue(cues, timeSec) {
  if (!Array.isArray(cues) || cues.length === 0) return null;
  const t = Number(timeSec);
  if (!Number.isFinite(t) || t < 0) return null;
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (t >= c.startSec && t <= c.endSec) return c;
  }
  return null;
}

/**
 * Pure evaluator for Diablo II-style Storyboard Plates (Ken Burns zoom/pan + cross-dissolve + vignette).
 */
export function evaluateStoryboardPlateFrame(plates, timeSec, reducedMotion = false) {
  if (!Array.isArray(plates) || plates.length === 0) return null;
  const totalSec = plates.reduce((acc, pl) => acc + Math.max(1.2, Number(pl.durationSec) || 6.0), 0);
  const t = Math.max(0, Number(timeSec) || 0);
  const completed = t >= totalSec;
  const clampedT = Math.min(t, Math.max(0, totalSec - 0.0001));

  let cursor = 0;
  let activeIndex = plates.length - 1;
  let localSec = 0;
  for (let i = 0; i < plates.length; i++) {
    const dur = Math.max(1.2, Number(plates[i].durationSec) || 6.0);
    if (clampedT < cursor + dur || i === plates.length - 1) {
      activeIndex = i;
      localSec = Math.max(0, clampedT - cursor);
      break;
    }
    cursor += dur;
  }

  const plate = plates[activeIndex];
  const dur = Math.max(1.2, Number(plate.durationSec) || 6.0);
  const localProgress = clamp01(localSec / dur);
  const smoothP = localProgress * localProgress * (3 - 2 * localProgress);
  const motionScale = reducedMotion ? 0.12 : 1.0;

  const zoom = plate.zoomFrom + (plate.zoomTo - plate.zoomFrom) * smoothP * motionScale;
  const tx = plate.panX * (smoothP - 0.5) * motionScale;
  const ty = plate.panY * (smoothP - 0.5) * motionScale;

  // Cross-dissolve envelope (0.55s fade-in from previous plate, 0.45s fade-out at end)
  const fadeInSec = Math.min(0.55, dur * 0.25);
  const fadeOutSec = Math.min(0.45, dur * 0.22);
  let opacity = 1.0;
  if (localSec < fadeInSec) {
    opacity = clamp01(localSec / Math.max(0.05, fadeInSec));
  } else if (activeIndex === plates.length - 1 && (dur - localSec) < fadeOutSec) {
    opacity = clamp01((dur - localSec) / Math.max(0.05, fadeOutSec));
  }

  return {
    plateIndex: activeIndex,
    plate,
    prevPlate: activeIndex > 0 ? plates[activeIndex - 1] : null,
    localSec,
    localProgress,
    totalSec,
    overallProgress: clamp01(t / Math.max(0.1, totalSec)),
    zoom,
    tx,
    ty,
    opacity,
    vignetteStrength: Number.isFinite(plate.vignetteStrength) ? plate.vignetteStrength : 0.78,
    completed,
  };
}

/**
 * Returns bridge-out transition timing (ms) tuned for theatrical handoff:
 * - flash_cut: crisp 2-frame impact flash (~140ms hold + fade)
 * - ascii_dissolve: 360ms ASCII glyph scanline sweep into engine canvas
 * - black_fade: 300ms clean dip-to-black handoff
 */
export function getBridgeOutConfig(bridgeOutType, reducedMotion = false) {
  const type = VALID_BRIDGE_SET.has(bridgeOutType) ? bridgeOutType : CINEMA_BRIDGE_TYPES.BLACK_FADE;
  if (reducedMotion) {
    return { type: CINEMA_BRIDGE_TYPES.BLACK_FADE, durationMs: 120, flashFrames: 0 };
  }
  if (type === CINEMA_BRIDGE_TYPES.FLASH_CUT) {
    return { type, durationMs: 140, flashFrames: 2 };
  }
  if (type === CINEMA_BRIDGE_TYPES.ASCII_DISSOLVE) {
    return { type, durationMs: 360, flashFrames: 0 };
  }
  return { type: CINEMA_BRIDGE_TYPES.BLACK_FADE, durationMs: 300, flashFrames: 0 };
}

/**
 * Builds an ASCII dissolve text pattern for bridging Tier 2 movies into live ASCII gameplay.
 */
export function buildAsciiDissolveMask(cols = 64, rows = 20, progress = 0.5) {
  const p = clamp01(progress);
  const ramp = ' .:-=+*#%@';
  const lines = [];
  for (let r = 0; r < rows; r++) {
    let row = '';
    for (let c = 0; c < cols; c++) {
      const wave = ((c * 13 + r * 29) % 17) / 17;
      const density = clamp01((1 - Math.abs(p * 2 - 1)) * 0.9 + wave * 0.35 - 0.15);
      const idx = Math.min(ramp.length - 1, Math.floor(density * ramp.length));
      row += ramp[idx];
    }
    lines.push(row);
  }
  return lines.join('\n');
}

/**
 * Creates a reusable Tier 2 Fullscreen Cinema Video & Diablo II Storyboard Plate Player controller.
 *
 * Works both in the browser (driving real DOM `<video>` / Ken Burns plate stage + 2.39:1/16:9 container
 * + chiaroscuro vignette + subtitles + bridge overlay) and headlessly in Node.js tests.
 */
export function createCinemaVideoPlayer(options = {}) {
  const manifestUrl = options.manifestUrl || '/assets/cinematics/cinematics_manifest.json';
  const fetchImpl = options.fetchImpl || (typeof fetch === 'function' ? fetch : null);
  const onAudioDuck = typeof options.onAudioDuck === 'function' ? options.onAudioDuck : () => {};
  const onAudioCue = typeof options.onAudioCue === 'function' ? options.onAudioCue : () => {};
  const onFallbackTier1 = typeof options.onFallbackTier1 === 'function' ? options.onFallbackTier1 : () => {};
  const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : () => {};
  const onCinemaComplete = typeof options.onCinemaComplete === 'function' ? options.onCinemaComplete : () => {};
  const getVolume = typeof options.getVolume === 'function' ? options.getVolume : () => 0.85;
  const isReducedMotion = typeof options.isReducedMotion === 'function' ? options.isReducedMotion : () => false;

  // Optional DOM references (wired by the host shell)
  const dom = options.dom || null;

  let cachedManifest = options.manifest ? validateCinemaManifest(options.manifest).manifest : null;
  let state = CINEMA_PLAYER_STATES.IDLE;
  let activeSession = null;
  let activeKeydownHandler = null;
  let activeKeyupHandler = null;
  let activeSkipBtnHandler = null;
  let activePauseBtnHandler = null;
  let holdTimer = null;
  let bridgeTimer = null;

  function setState(nextState, detail = {}) {
    state = nextState;
    try {
      onStateChange({ state, slotId: activeSession?.slot?.slotId || null, ...detail });
    } catch (_) {
      // Never let listener error soft-lock cinema playback
    }
  }

  async function ensureManifest(forceReload = false) {
    if (cachedManifest && !forceReload) return cachedManifest;
    const res = await loadCinemaManifest(manifestUrl, { fetchImpl });
    if (res.ok && res.manifest) {
      cachedManifest = res.manifest;
      return cachedManifest;
    }
    return cachedManifest;
  }

  function setManifest(rawManifest) {
    const res = validateCinemaManifest(rawManifest);
    if (res.ok && res.manifest) {
      cachedManifest = res.manifest;
    }
    return res;
  }

  async function loadSubtitlesForSlot(slot, customSubtitles = null) {
    if (customSubtitles) return parseSubtitleTrack(customSubtitles);
    if (Array.isArray(slot?.subtitles) && slot.subtitles.length > 0) {
      return parseSubtitleTrack(slot.subtitles);
    }
    // Synthesize subtitle cues from storyboard plate speaker/subtitle entries if present
    if (Array.isArray(slot?.plates) && slot.plates.length > 0) {
      const synthesized = [];
      let cursor = 0;
      for (let i = 0; i < slot.plates.length; i++) {
        const pl = slot.plates[i];
        const dur = Math.max(1.2, Number(pl.durationSec) || 6.0);
        if (pl.subtitle) {
          synthesized.push({
            startSec: cursor + 0.25,
            endSec: cursor + Math.max(1.0, dur - 0.25),
            speaker: pl.speaker || '',
            text: pl.subtitle,
          });
        }
        cursor += dur;
      }
      if (synthesized.length > 0) return synthesized;
    }
    if (!slot?.subtitlesTrack || !fetchImpl) return [];
    try {
      const res = await fetchImpl(slot.subtitlesTrack, { cache: 'no-cache' });
      if (!res || !res.ok) return [];
      const json = await res.json();
      return parseSubtitleTrack(json);
    } catch (_) {
      return [];
    }
  }

  function clearDomHandlers() {
    if (holdTimer) {
      clearInterval(holdTimer);
      holdTimer = null;
    }
    if (bridgeTimer) {
      clearTimeout(bridgeTimer);
      bridgeTimer = null;
    }
    if (activeKeydownHandler && typeof window !== 'undefined') {
      window.removeEventListener('keydown', activeKeydownHandler, true);
      activeKeydownHandler = null;
    }
    if (activeKeyupHandler && typeof window !== 'undefined') {
      window.removeEventListener('keyup', activeKeyupHandler, true);
      activeKeyupHandler = null;
    }
    if (activeSkipBtnHandler && dom?.skipBtn) {
      dom.skipBtn.removeEventListener('click', activeSkipBtnHandler);
      activeSkipBtnHandler = null;
    }
    if (activePauseBtnHandler && dom?.pauseBtn) {
      dom.pauseBtn.removeEventListener('click', activePauseBtnHandler);
      activePauseBtnHandler = null;
    }
  }

  function hideDomOverlay() {
    if (!dom?.root) return;
    dom.root.classList.remove('active', 'cinema-bridging', 'cinema-paused');
    dom.root.dataset.paused = '0';
    dom.root.dataset.mode = '';
    dom.root.setAttribute('aria-hidden', 'true');
    if (dom.subtitleBox) {
      dom.subtitleBox.style.display = 'none';
      dom.subtitleBox.textContent = '';
    }
    if (dom.bridgeLayer) {
      dom.bridgeLayer.className = 'cinema-bridge-layer';
      dom.bridgeLayer.textContent = '';
    }
    if (dom.plateStage) {
      dom.plateStage.style.display = 'none';
    }
    if (dom.plateImg) {
      dom.plateImg.removeAttribute('src');
      dom.plateImg.style.transform = '';
      dom.plateImg.style.opacity = '0';
    }
    if (dom.platePrevImg) {
      dom.platePrevImg.removeAttribute('src');
      dom.platePrevImg.style.transform = '';
      dom.platePrevImg.style.opacity = '0';
    }
    if (dom.video) {
      dom.video.style.display = 'block';
      try {
        dom.video.pause();
        dom.video.removeAttribute('src');
        if (typeof dom.video.load === 'function') dom.video.load();
      } catch (_) {}
    }
  }

  function renderSubtitleDom(cue) {
    if (!dom?.subtitleBox) return;
    if (!cue || !cue.text) {
      dom.subtitleBox.style.display = 'none';
      dom.subtitleBox.textContent = '';
      return;
    }
    dom.subtitleBox.style.display = 'block';
    const prefix = cue.speaker ? `${cue.speaker}: ` : '';
    dom.subtitleBox.textContent = `${prefix}${cue.text}`;
  }

  function runBridgeOut(slot, skipped, instantBridge = false) {
    const cfg = getBridgeOutConfig(slot.bridgeOutType, isReducedMotion());
    setState(CINEMA_PLAYER_STATES.BRIDGING_OUT, {
      bridgeOutType: cfg.type,
      durationMs: instantBridge ? 0 : cfg.durationMs,
      skipped,
    });

    if (dom?.root && dom?.bridgeLayer) {
      dom.root.classList.add('cinema-bridging');
      dom.bridgeLayer.className = `cinema-bridge-layer active bridge-${cfg.type}`;
      if (cfg.type === CINEMA_BRIDGE_TYPES.ASCII_DISSOLVE) {
        dom.bridgeLayer.textContent = buildAsciiDissolveMask(72, 22, 0.48);
      } else {
        dom.bridgeLayer.textContent = '';
      }
    }

    if (instantBridge || cfg.durationMs <= 0) {
      return Promise.resolve({
        bridgeOutType: cfg.type,
        durationMs: 0,
        flashFrames: cfg.flashFrames,
      });
    }

    return new Promise((resolve) => {
      bridgeTimer = setTimeout(() => {
        bridgeTimer = null;
        resolve({
          bridgeOutType: cfg.type,
          durationMs: cfg.durationMs,
          flashFrames: cfg.flashFrames,
        });
      }, cfg.durationMs);
      if (bridgeTimer && typeof bridgeTimer.unref === 'function') {
        bridgeTimer.unref();
      }
    });
  }

  function togglePause() {
    if (!activeSession || activeSession.settled) return false;
    return activeSession.togglePause();
  }

  function triggerSkip(reason = 'user_skip') {
    if (!activeSession || activeSession.settled) return false;
    activeSession.finish({ outcome: 'skipped', reason });
    return true;
  }

  function stop() {
    if (activeSession && !activeSession.settled) {
      activeSession.finish({ outcome: 'skipped', reason: 'stopped', instantBridge: true });
      return true;
    }
    clearDomHandlers();
    hideDomOverlay();
    try { onAudioDuck(false, { reason: 'stop' }); } catch (_) {}
    setState(CINEMA_PLAYER_STATES.IDLE);
    return false;
  }

  /**
   * Plays a registered Tier 2 slot (`video` or `storyboard_plates`), or gracefully falls back to Tier 1.
   */
  async function playSlot(slotId, playOpts = {}) {
    if (activeSession && !activeSession.settled) {
      activeSession.finish({ outcome: 'skipped', reason: 'preempted', instantBridge: true });
    }

    const manifest = playOpts.manifest
      ? validateCinemaManifest(playOpts.manifest).manifest
      : await ensureManifest();
    const slot = playOpts.slotOverride
      ? normalizeCinemaSlot(playOpts.slotOverride)
      : resolveCinemaSlot(manifest, slotId);

    if (!slot) {
      const fallbackResult = {
        played: false,
        outcome: 'fallback_tier1',
        slotId: String(slotId || ''),
        cinematicId: `tier2_${String(slotId || 'unknown')}`,
        reason: 'slot_not_found',
        fallbackTriggered: true,
        fallbackTier1SceneId: sanitizeString(playOpts.fallbackTier1SceneId, ''),
        bridgeOut: null,
        subtitleHistory: [],
      };
      setState(CINEMA_PLAYER_STATES.FALLBACK_TIER1, fallbackResult);
      try { onFallbackTier1(fallbackResult); } catch (_) {}
      setState(CINEMA_PLAYER_STATES.IDLE);
      return fallbackResult;
    }

    const hasMediaAdapter = Boolean(playOpts.mediaAdapter && typeof playOpts.mediaAdapter.start === 'function');
    const forceReady = Boolean(playOpts.forceReady);
    const isPlatesMode = slot.playbackType === CINEMA_PLAYBACK_TYPES.STORYBOARD_PLATES && slot.plates.length > 0;
    const isExplicitFallback = slot.playbackType === CINEMA_PLAYBACK_TYPES.TIER1_FALLBACK;
    const hasVideoSrc = Boolean(slot.videoSrc || slot.videoSrcWebm);
    const isSlotReady = !isExplicitFallback && (
      forceReady
      || hasMediaAdapter
      || (slot.status === CINEMA_SLOT_STATUSES.READY && (isPlatesMode || hasVideoSrc))
    );

    if (!isSlotReady) {
      const pendingReason = isExplicitFallback
        ? 'tier1_fallback'
        : (slot.status === CINEMA_SLOT_STATUSES.PENDING_MEDIA
          ? 'pending_media'
          : (slot.status === CINEMA_SLOT_STATUSES.PENDING_RENDER ? 'pending_render' : 'missing_video_src'));
      const fallbackResult = {
        played: false,
        outcome: 'fallback_tier1',
        slotId: slot.slotId,
        cinematicId: slot.cinematicId,
        reason: pendingReason,
        fallbackTriggered: true,
        fallbackTier1SceneId: slot.fallbackTier1SceneId || sanitizeString(playOpts.fallbackTier1SceneId, ''),
        bridgeOut: null,
        subtitleHistory: [],
      };
      setState(CINEMA_PLAYER_STATES.FALLBACK_TIER1, fallbackResult);
      try { onFallbackTier1(fallbackResult); } catch (_) {}
      setState(CINEMA_PLAYER_STATES.IDLE);
      return fallbackResult;
    }

    setState(CINEMA_PLAYER_STATES.LOADING, { slotId: slot.slotId });
    const cues = await loadSubtitlesForSlot(slot, playOpts.subtitlesData || null);
    const instantBridge = Boolean(playOpts.instantBridge);
    const holdToSkipMs = Math.max(0, Number(playOpts.holdToSkipMs) || 0);

    return new Promise((resolve) => {
      let settled = false;
      let paused = false;
      let audioDucked = false;
      let currentSubtitle = null;
      const subtitleHistory = [];
      let cleanupMedia = () => {};
      let applyPauseToMedia = () => {};

      const session = {
        slot,
        get settled() { return settled; },
        get paused() { return paused; },
        get currentSubtitle() { return currentSubtitle; },
        togglePause: () => {
          if (settled) return false;
          paused = !paused;
          if (dom?.root) {
            dom.root.classList.toggle('cinema-paused', paused);
            dom.root.dataset.paused = paused ? '1' : '0';
          }
          if (dom?.pauseBtn) {
            dom.pauseBtn.textContent = paused ? 'Resume [Space]' : 'Pause [Space]';
          }
          try { applyPauseToMedia(paused); } catch (_) {}
          setState(paused ? CINEMA_PLAYER_STATES.PAUSED : CINEMA_PLAYER_STATES.PLAYING, {
            slotId: slot.slotId,
            paused,
          });
          return paused;
        },
        finish: async ({ outcome, reason = '', instantBridge: forceInstant = false }) => {
          if (settled) return;
          settled = true;
          paused = false;
          clearDomHandlers();
          try { cleanupMedia(); } catch (_) {}

          const isFallback = outcome === 'fallback_tier1';
          let bridgeOut = null;

          if (!isFallback) {
            bridgeOut = await runBridgeOut(slot, outcome === 'skipped', instantBridge || forceInstant);
          }

          hideDomOverlay();

          if (audioDucked) {
            audioDucked = false;
            try { onAudioDuck(false, { slotId: slot.slotId, outcome }); } catch (_) {}
          }

          activeSession = null;

          if (isFallback) {
            const fbResult = {
              played: false,
              outcome: 'fallback_tier1',
              slotId: slot.slotId,
              cinematicId: slot.cinematicId,
              reason: reason || 'media_error',
              fallbackTriggered: true,
              fallbackTier1SceneId: slot.fallbackTier1SceneId || sanitizeString(playOpts.fallbackTier1SceneId, ''),
              bridgeOut: null,
              subtitleHistory,
            };
            setState(CINEMA_PLAYER_STATES.FALLBACK_TIER1, fbResult);
            try { onFallbackTier1(fbResult); } catch (_) {}
            setState(CINEMA_PLAYER_STATES.IDLE);
            resolve(fbResult);
            return;
          }

          const finalState = outcome === 'skipped' ? CINEMA_PLAYER_STATES.SKIPPED : CINEMA_PLAYER_STATES.COMPLETED;
          const result = {
            played: true,
            outcome,
            reason: reason || outcome,
            slotId: slot.slotId,
            cinematicId: slot.cinematicId,
            playbackType: slot.playbackType,
            bridgeOut,
            fallbackTriggered: false,
            fallbackTier1SceneId: slot.fallbackTier1SceneId || '',
            subtitleHistory,
          };
          setState(finalState, result);
          try { onCinemaComplete(result); } catch (_) {}
          setState(CINEMA_PLAYER_STATES.IDLE);
          resolve(result);
        },
      };

      activeSession = session;

      function handleTimeUpdate(timeSec, durationOverride = 0) {
        if (settled) return;
        const cue = resolveActiveSubtitleCue(cues, timeSec);
        if (cue !== currentSubtitle) {
          currentSubtitle = cue;
          if (cue) subtitleHistory.push(cue);
          renderSubtitleDom(cue);
          if (typeof playOpts.onSubtitleChange === 'function') {
            try { playOpts.onSubtitleChange(cue, timeSec); } catch (_) {}
          }
        }
        const totalDur = durationOverride > 0 ? durationOverride : slot.durationSec;
        if (dom?.progressFill && totalDur > 0) {
          const pct = Math.round(clamp01(timeSec / totalDur) * 100);
          dom.progressFill.style.width = `${pct}%`;
        }
      }

      // Duck game BGM as cinema playback begins
      audioDucked = true;
      try { onAudioDuck(true, { slotId: slot.slotId, level: 0.06 }); } catch (_) {}

      // Mount DOM overlay if available
      if (dom?.root) {
        dom.root.dataset.aspect = slot.aspectRatio || '2.39:1';
        dom.root.dataset.slotId = slot.slotId;
        dom.root.dataset.mode = isPlatesMode ? 'storyboard_plates' : 'video';
        dom.root.dataset.paused = '0';
        dom.root.classList.remove('cinema-bridging', 'cinema-paused');
        dom.root.classList.add('active');
        dom.root.setAttribute('aria-hidden', 'false');
        if (dom.titleEl) dom.titleEl.textContent = slot.title;
        if (dom.actLabelEl) dom.actLabelEl.textContent = slot.actLabel || 'CINEMA';
        if (dom.progressFill) dom.progressFill.style.width = '0%';
        if (dom.pauseBtn) {
          dom.pauseBtn.textContent = 'Pause [Space]';
          activePauseBtnHandler = (ev) => {
            ev?.preventDefault?.();
            session.togglePause();
          };
          dom.pauseBtn.addEventListener('click', activePauseBtnHandler);
        }
        if (dom.skipBtn) {
          activeSkipBtnHandler = (ev) => {
            ev?.preventDefault?.();
            session.finish({ outcome: 'skipped', reason: 'skip_button' });
          };
          dom.skipBtn.addEventListener('click', activeSkipBtnHandler);
        }
      }

      // Bind [Space] pause/resume + [Enter]/[Esc] skip safety
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        let holdElapsedMs = 0;
        let holdActive = false;
        activeKeydownHandler = (ev) => {
          if (settled) return;
          if (ev.code === 'Space') {
            ev.preventDefault();
            ev.stopPropagation();
            session.togglePause();
            return;
          }
          if (ev.code !== 'Escape' && ev.code !== 'Enter') return;
          ev.preventDefault();
          ev.stopPropagation();
          if (holdToSkipMs <= 0) {
            session.finish({ outcome: 'skipped', reason: `key_${ev.code}` });
            return;
          }
          if (!holdActive) {
            holdActive = true;
            holdElapsedMs = 0;
            holdTimer = setInterval(() => {
              if (settled) return;
              holdElapsedMs += 30;
              if (dom?.skipProgressFill) {
                dom.skipProgressFill.style.width = `${Math.round(clamp01(holdElapsedMs / holdToSkipMs) * 100)}%`;
              }
              if (holdElapsedMs >= holdToSkipMs) {
                session.finish({ outcome: 'skipped', reason: `hold_${ev.code}` });
              }
            }, 30);
          }
        };
        activeKeyupHandler = (ev) => {
          if (ev.code !== 'Escape' && ev.code !== 'Enter') return;
          holdActive = false;
          holdElapsedMs = 0;
          if (holdTimer) {
            clearInterval(holdTimer);
            holdTimer = null;
          }
          if (dom?.skipProgressFill) dom.skipProgressFill.style.width = '0%';
        };
        window.addEventListener('keydown', activeKeydownHandler, true);
        window.addEventListener('keyup', activeKeyupHandler, true);
      }

      // Branch A: Injected Media Adapter (verified mock stub or custom renderer)
      if (hasMediaAdapter) {
        setState(CINEMA_PLAYER_STATES.PLAYING, { slotId: slot.slotId, mode: 'adapter' });
        try {
          const adapterHandle = playOpts.mediaAdapter.start(slot, {
            onTimeUpdate: handleTimeUpdate,
            onEnded: () => session.finish({ outcome: 'completed', reason: 'media_ended' }),
            onError: (reason = 'adapter_error') => session.finish({ outcome: 'fallback_tier1', reason }),
            onSkip: (reason = 'adapter_skip') => session.finish({ outcome: 'skipped', reason }),
          });
          if (adapterHandle && typeof adapterHandle.stop === 'function') {
            cleanupMedia = () => adapterHandle.stop();
          }
        } catch (err) {
          session.finish({ outcome: 'fallback_tier1', reason: err?.message || 'adapter_exception' });
        }
        return;
      }

      // Branch B: Diablo II-Style Fullscreen High-Detail Storyboard Plates (60fps Ken Burns + Vignette + Film Grain)
      if (isPlatesMode) {
        const plateStage = dom?.plateStage || null;
        const plateImg = dom?.plateImg || null;
        if (!plateStage || !plateImg) {
          session.finish({ outcome: 'fallback_tier1', reason: 'missing_plate_stage' });
          return;
        }
        if (dom?.video) dom.video.style.display = 'none';
        plateStage.style.display = 'block';

        let rafId = null;
        let elapsedSec = 0;
        let lastFrameMs = typeof playOpts.nowFn === 'function'
          ? playOpts.nowFn()
          : ((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0);
        let activePlateIdx = -1;
        let loadFailed = false;

        const onImgErr = () => {
          loadFailed = true;
          session.finish({ outcome: 'fallback_tier1', reason: 'plate_image_load_error' });
        };
        plateImg.addEventListener('error', onImgErr);

        const stepPlates = (nowMs) => {
          if (settled || loadFailed) return;
          const dtSec = Math.min(0.1, Math.max(0, (nowMs - lastFrameMs) / 1000));
          lastFrameMs = nowMs;
          if (!paused) {
            elapsedSec += dtSec;
          }
          const frame = evaluateStoryboardPlateFrame(slot.plates, elapsedSec, isReducedMotion());
          if (!frame || frame.completed) {
            session.finish({ outcome: 'completed', reason: 'plates_completed' });
            return;
          }
          if (frame.plateIndex !== activePlateIdx) {
            const prevSrc = activePlateIdx >= 0 ? slot.plates[activePlateIdx]?.imageSrc : '';
            activePlateIdx = frame.plateIndex;
            if (dom?.platePrevImg && prevSrc) {
              dom.platePrevImg.src = prevSrc;
              dom.platePrevImg.style.opacity = '1';
            }
            plateImg.src = frame.plate.imageSrc;
            if (frame.plate.audioCue) {
              try { onAudioCue(frame.plate.audioCue, { slotId: slot.slotId, plateIndex: activePlateIdx }); } catch (_) {}
            }
          }
          plateImg.style.opacity = frame.opacity.toFixed(3);
          plateImg.style.transform = `translate3d(${frame.tx.toFixed(2)}px, ${frame.ty.toFixed(2)}px, 0) scale(${frame.zoom.toFixed(4)})`;
          if (dom?.platePrevImg) {
            const prevOp = frame.plateIndex > 0 ? clamp01(1 - frame.opacity) : 0;
            dom.platePrevImg.style.opacity = prevOp.toFixed(3);
          }
          if (dom?.vignetteLayer) {
            dom.vignetteLayer.style.opacity = String(frame.vignetteStrength.toFixed(2));
          }
          handleTimeUpdate(elapsedSec, frame.totalSec);
          if (typeof requestAnimationFrame === 'function') {
            rafId = requestAnimationFrame(stepPlates);
          }
        };

        cleanupMedia = () => {
          plateImg.removeEventListener('error', onImgErr);
          if (rafId !== null && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        };
        applyPauseToMedia = (isPaused) => {
          if (!isPaused) {
            lastFrameMs = typeof playOpts.nowFn === 'function'
              ? playOpts.nowFn()
              : ((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0);
          }
        };

        setState(CINEMA_PLAYER_STATES.PLAYING, { slotId: slot.slotId, mode: 'storyboard_plates', plateCount: slot.plates.length });
        if (typeof requestAnimationFrame === 'function') {
          rafId = requestAnimationFrame(stepPlates);
        } else {
          stepPlates(lastFrameMs + 16);
        }
        return;
      }

      // Branch C: Real browser HTMLVideoElement playback
      const videoEl = dom?.video || null;
      if (!videoEl) {
        session.finish({ outcome: 'fallback_tier1', reason: 'missing_video_element' });
        return;
      }
      if (dom?.plateStage) dom.plateStage.style.display = 'none';
      videoEl.style.display = 'block';

      const canPlayWebm = typeof videoEl.canPlayType === 'function' && Boolean(videoEl.canPlayType('video/webm; codecs="vp9"'));
      const chosenSrc = (canPlayWebm && slot.videoSrcWebm) ? slot.videoSrcWebm : slot.videoSrc;
      if (!chosenSrc) {
        session.finish({ outcome: 'fallback_tier1', reason: 'empty_video_src' });
        return;
      }

      const onTime = () => handleTimeUpdate(Number(videoEl.currentTime) || 0, Number(videoEl.duration) || slot.durationSec);
      const onEnded = () => session.finish({ outcome: 'completed', reason: 'video_ended' });
      const onError = () => {
        if (chosenSrc === slot.videoSrcWebm && slot.videoSrc && videoEl.dataset.fallbackTried !== '1') {
          videoEl.dataset.fallbackTried = '1';
          videoEl.src = slot.videoSrc;
          const retryPromise = videoEl.play?.();
          if (retryPromise && typeof retryPromise.catch === 'function') {
            retryPromise.catch(() => session.finish({ outcome: 'fallback_tier1', reason: 'video_fallback_play_failed' }));
          }
          return;
        }
        session.finish({ outcome: 'fallback_tier1', reason: 'video_load_error' });
      };

      cleanupMedia = () => {
        videoEl.removeEventListener('timeupdate', onTime);
        videoEl.removeEventListener('ended', onEnded);
        videoEl.removeEventListener('error', onError);
        try { videoEl.pause(); } catch (_) {}
      };
      applyPauseToMedia = (isPaused) => {
        if (isPaused) {
          videoEl.pause?.();
        } else {
          const p = videoEl.play?.();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      };

      videoEl.dataset.fallbackTried = '0';
      if (slot.posterSrc) videoEl.poster = slot.posterSrc;
      videoEl.volume = clamp01(getVolume());
      videoEl.muted = false;
      videoEl.playsInline = true;
      videoEl.preload = 'auto';
      videoEl.addEventListener('timeupdate', onTime);
      videoEl.addEventListener('ended', onEnded);
      videoEl.addEventListener('error', onError);
      videoEl.src = chosenSrc;

      setState(CINEMA_PLAYER_STATES.PLAYING, { slotId: slot.slotId, mode: 'video', src: chosenSrc });

      try {
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (settled) return;
            videoEl.muted = true;
            const mutedRetry = videoEl.play?.();
            if (mutedRetry && typeof mutedRetry.catch === 'function') {
              mutedRetry.catch(() => session.finish({ outcome: 'fallback_tier1', reason: 'autoplay_blocked' }));
            }
          });
        }
      } catch (_) {
        session.finish({ outcome: 'fallback_tier1', reason: 'video_play_exception' });
      }
    });
  }

  /**
   * Local Sandbox preview helper for testing dropped `.mp4`/`.webm` movies or keyframe plate images
   * directly inside the Diablo II fullscreen player with chosen bridgeOutType and subtitles.
   */
  async function playLocalPreview(previewOpts = {}) {
    const mode = previewOpts.playbackType === CINEMA_PLAYBACK_TYPES.STORYBOARD_PLATES
      ? CINEMA_PLAYBACK_TYPES.STORYBOARD_PLATES
      : CINEMA_PLAYBACK_TYPES.VIDEO;
    const slotOverride = {
      slotId: sanitizeString(previewOpts.slotId, 'sandbox_local_preview'),
      cinematicId: 'tier2_sandbox_preview',
      title: sanitizeString(previewOpts.title, 'Tier 2 Cinema Preview'),
      actLabel: sanitizeString(previewOpts.actLabel, 'SANDBOX CINEMA PREVIEW'),
      playbackType: mode,
      videoSrc: mode === CINEMA_PLAYBACK_TYPES.VIDEO ? sanitizeString(previewOpts.videoSrc, '') : '',
      plates: mode === CINEMA_PLAYBACK_TYPES.STORYBOARD_PLATES && Array.isArray(previewOpts.plates)
        ? previewOpts.plates
        : [],
      subtitles: Array.isArray(previewOpts.subtitles) ? previewOpts.subtitles : [],
      durationSec: Number(previewOpts.durationSec) || 12,
      aspectRatio: previewOpts.aspectRatio === '16:9' ? '16:9' : '2.39:1',
      bridgeOutType: VALID_BRIDGE_SET.has(previewOpts.bridgeOutType)
        ? previewOpts.bridgeOutType
        : CINEMA_BRIDGE_TYPES.ASCII_DISSOLVE,
      status: CINEMA_SLOT_STATUSES.READY,
      fallbackTier1SceneId: '',
    };
    return playSlot(slotOverride.slotId, {
      slotOverride,
      forceReady: true,
      instantBridge: Boolean(previewOpts.instantBridge),
    });
  }

  return {
    ensureManifest,
    setManifest,
    getManifest: () => cachedManifest,
    getState: () => state,
    isActive: () => Boolean(activeSession && !activeSession.settled),
    isPaused: () => Boolean(activeSession && activeSession.paused),
    getActiveSlot: () => activeSession?.slot || null,
    playSlot,
    playLocalPreview,
    togglePause,
    skip: triggerSkip,
    stop,
  };
}
