/**
 * Anvil2D — Pure Engine Keyframe / Camera / Pose Timeline Sequencer
 * 100% game-agnostic, deterministic, zero-allocation hot-loop evaluation.
 */

export const TIMELINE_STATES = Object.freeze({
  IDLE: 'IDLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  HANDOFF: 'HANDOFF',
  RECOVERY: 'RECOVERY',
  COMPLETE: 'COMPLETE',
});

export const TIMELINE_EASINGS = Object.freeze({
  LINEAR: 'linear',
  EASE_OUT_CUBIC: 'easeOutCubic',
  EASE_IN_OUT_CUBIC: 'easeInOutCubic',
  STEP: 'step',
});

export function evalEasing(name, t) {
  const u = t <= 0 ? 0 : (t >= 1 ? 1 : t);
  if (name === TIMELINE_EASINGS.STEP) return u < 1 ? 0 : 1;
  if (name === TIMELINE_EASINGS.EASE_OUT_CUBIC) {
    const inv = 1 - u;
    return 1 - inv * inv * inv;
  }
  if (name === TIMELINE_EASINGS.EASE_IN_OUT_CUBIC) {
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) * 0.5;
  }
  return u;
}

/**
 * Sample a sorted numeric keyframe track [{ frame, value, easing? }].
 */
export function sampleNumericTrack(track, frame, fallback = 0) {
  if (!track || track.length === 0) return fallback;
  const n = track.length;
  if (frame <= track[0].frame) return track[0].value;
  if (frame >= track[n - 1].frame) return track[n - 1].value;
  for (let i = 0; i < n - 1; i++) {
    const a = track[i];
    const b = track[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const span = b.frame - a.frame;
      if (span <= 0) return b.value;
      const t = evalEasing(b.easing || a.easing || TIMELINE_EASINGS.LINEAR, (frame - a.frame) / span);
      return a.value + (b.value - a.value) * t;
    }
  }
  return track[n - 1].value;
}

/**
 * Sample a discrete state/pose track [{ frame, value }].
 */
export function sampleDiscreteTrack(track, frame, fallback = null) {
  if (!track || track.length === 0) return fallback;
  let chosen = fallback;
  for (let i = 0; i < track.length; i++) {
    if (track[i].frame <= frame) chosen = track[i].value;
    else break;
  }
  return chosen;
}

export function createTimelineRunner(clip = null) {
  return {
    clip: clip || null,
    state: clip ? TIMELINE_STATES.PLAYING : TIMELINE_STATES.IDLE,
    frame: 0,
    totalFrames: Math.max(1, Number(clip?.totalFrames) || 60),
    handoffFrames: Math.max(0, Number(clip?.handoffFrames) || 10),
    recoveryFrame: 0,
    speed: 1,
    controlsLocked: Boolean(clip?.controlsLocked),
    lastMarkerIndex: -1,
    cameraZoom: 1,
    cameraX: Number(clip?.cameraX) || 0,
    cameraY: Number(clip?.cameraY) || 0,
    letterbox: 0,
    heroPose: null,
    actorPose: null,
  };
}

export function loadTimelineClip(runner, clip, autoPlay = true) {
  if (!runner) return null;
  runner.clip = clip || null;
  runner.frame = 0;
  runner.totalFrames = Math.max(1, Number(clip?.totalFrames) || 60);
  runner.handoffFrames = Math.max(0, Number(clip?.handoffFrames) || 10);
  runner.recoveryFrame = 0;
  runner.speed = 1;
  runner.lastMarkerIndex = -1;
  runner.controlsLocked = Boolean(clip?.controlsLocked);
  runner.state = clip ? (autoPlay ? TIMELINE_STATES.PLAYING : TIMELINE_STATES.PAUSED) : TIMELINE_STATES.IDLE;
  return evaluateTimelineAt(runner, 0, null);
}

export function seekTimeline(runner, frame, out = null) {
  if (!runner) return out;
  const clamped = Math.max(0, Math.min(runner.totalFrames, Number(frame) || 0));
  runner.frame = clamped;
  runner.lastMarkerIndex = -1;
  if (runner.clip) {
    const markers = runner.clip.markers;
    if (markers) {
      for (let i = 0; i < markers.length; i++) {
        if (markers[i].frame <= clamped) runner.lastMarkerIndex = i;
      }
    }
  }
  return evaluateTimelineAt(runner, clamped, out);
}

export function skipTimelineToHandoff(runner) {
  if (!runner) return false;
  runner.frame = runner.totalFrames;
  runner.controlsLocked = false;
  runner.speed = 1;
  runner.state = runner.handoffFrames > 0 ? TIMELINE_STATES.RECOVERY : TIMELINE_STATES.COMPLETE;
  runner.recoveryFrame = 0;
  return true;
}

export function evaluateTimelineAt(runner, frame, out = null) {
  const clip = runner?.clip;
  const f = Math.max(0, Math.min(runner?.totalFrames || 1, frame));
  const zoom = clip?.tracks?.cameraZoom
    ? sampleNumericTrack(clip.tracks.cameraZoom, f, clip.cameraZoom || 1)
    : (clip?.cameraZoom || 1);
  const camX = clip?.tracks?.cameraX
    ? sampleNumericTrack(clip.tracks.cameraX, f, clip.cameraX || 0)
    : (clip?.cameraX || 0);
  const camY = clip?.tracks?.cameraY
    ? sampleNumericTrack(clip.tracks.cameraY, f, clip.cameraY || 0)
    : (clip?.cameraY || 0);
  const letterbox = clip?.tracks?.letterbox
    ? sampleNumericTrack(clip.tracks.letterbox, f, clip.letterbox || 0)
    : (clip?.letterbox || 0);
  const heroPose = sampleDiscreteTrack(clip?.tracks?.heroPose, f, clip?.heroPose || null);
  const actorPose = sampleDiscreteTrack(clip?.tracks?.actorPose, f, clip?.actorPose || null);

  if (runner) {
    runner.cameraZoom = zoom;
    runner.cameraX = camX;
    runner.cameraY = camY;
    runner.letterbox = letterbox;
    runner.heroPose = heroPose;
    runner.actorPose = actorPose;
  }

  if (out) {
    out.state = runner ? runner.state : TIMELINE_STATES.IDLE;
    out.frame = f;
    out.totalFrames = runner ? runner.totalFrames : 1;
    out.progress = f / Math.max(1, runner ? runner.totalFrames : 1);
    out.controlsLocked = Boolean(runner?.controlsLocked);
    out.cameraZoom = zoom;
    out.cameraX = camX;
    out.cameraY = camY;
    out.letterbox = letterbox;
    out.heroPose = heroPose;
    out.actorPose = actorPose;
    out.justEnteredHandoff = false;
    out.justCompleted = false;
    return out;
  }
  return runner;
}

/**
 * Zero-allocation per-frame stepper. Transitions cleanly:
 * PLAYING -> HANDOFF (controls released immediately) -> RECOVERY (smooth camera/letterbox blend out) -> COMPLETE.
 */
export function stepTimeline(runner, dtFrames = 1, out = null, onMarker = null) {
  if (!runner || !runner.clip || runner.state === TIMELINE_STATES.IDLE || runner.state === TIMELINE_STATES.COMPLETE) {
    if (out) {
      out.state = runner ? runner.state : TIMELINE_STATES.IDLE;
      out.controlsLocked = false;
      out.cameraZoom = 1;
      out.letterbox = 0;
      out.justEnteredHandoff = false;
      out.justCompleted = false;
    }
    return out || runner;
  }

  if (runner.state === TIMELINE_STATES.PAUSED) {
    return evaluateTimelineAt(runner, runner.frame, out);
  }

  if (runner.state === TIMELINE_STATES.RECOVERY) {
    runner.controlsLocked = false;
    runner.recoveryFrame += Math.max(1, dtFrames);
    const recSpan = Math.max(1, runner.handoffFrames);
    const blend = Math.max(0, 1 - runner.recoveryFrame / recSpan);
    const eased = evalEasing(TIMELINE_EASINGS.EASE_OUT_CUBIC, blend);
    const res = evaluateTimelineAt(runner, runner.totalFrames, out);
    const blendedZoom = 1 + (runner.cameraZoom - 1) * eased;
    const blendedLb = runner.letterbox * eased;
    runner.cameraZoom = blendedZoom;
    runner.letterbox = blendedLb;
    const done = runner.recoveryFrame >= recSpan;
    if (done) {
      runner.state = TIMELINE_STATES.COMPLETE;
      runner.cameraZoom = 1;
      runner.letterbox = 0;
    }
    if (out) {
      out.state = runner.state;
      out.controlsLocked = false;
      out.cameraZoom = runner.cameraZoom;
      out.letterbox = runner.letterbox;
      out.justCompleted = done;
    }
    return res;
  }

  const inc = Math.max(0.1, Number(dtFrames) || 1) * Math.max(0.25, Number(runner.speed) || 1);
  runner.frame = Math.min(runner.totalFrames, runner.frame + inc);

  const markers = runner.clip.markers;
  if (markers && markers.length > 0 && typeof onMarker === 'function') {
    for (let i = runner.lastMarkerIndex + 1; i < markers.length; i++) {
      if (markers[i].frame <= runner.frame) {
        runner.lastMarkerIndex = i;
        onMarker(markers[i], runner);
      } else {
        break;
      }
    }
  }

  const res = evaluateTimelineAt(runner, runner.frame, out);
  if (runner.frame >= runner.totalFrames) {
    runner.controlsLocked = false;
    runner.speed = 1;
    if (runner.handoffFrames > 0) {
      runner.state = TIMELINE_STATES.RECOVERY;
      runner.recoveryFrame = 0;
      if (out) {
        out.state = TIMELINE_STATES.HANDOFF;
        out.controlsLocked = false;
        out.justEnteredHandoff = true;
      }
    } else {
      runner.state = TIMELINE_STATES.COMPLETE;
      if (out) {
        out.state = TIMELINE_STATES.COMPLETE;
        out.controlsLocked = false;
        out.justEnteredHandoff = true;
        out.justCompleted = true;
      }
    }
  }
  return res;
}
