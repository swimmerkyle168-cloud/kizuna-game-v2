/**
 * KIZUNA IN-HOUSE FORGE — KEYFRAME TIMELINE, POSE LIBRARY, ANIMATION MIXER,
 * ROOT MOTION, SECONDARY SPRINGS & 7-ATTACK BOSS MOVESET AUTHORING
 */
import * as THREE from 'three';
import { resetRigPose } from '../shared/kizuna_3d_skeletal_engine.mjs';
import { enforceRigJointLimits, syncRigBonesToSkeleton } from './rigging_skinning.mjs';

export const INTERPOLATION_MODES = Object.freeze({
  STEP: 'STEP',
  LINEAR: 'LINEAR',
  CUBICSPLINE: 'CUBICSPLINE'
});

export const ATTACK_STAGE_MARKERS = Object.freeze([
  'windup',
  'telegraph_peak',
  'active_strike',
  'follow_through',
  'recovery'
]);

export const FRAME_EVENT_TYPES = Object.freeze([
  'SPAWN_TELEGRAPH',
  'FIRE_SOCKET',
  'SPAWN_BEAM',
  'HITBOX_ACTIVE',
  'SFX_TRIGGER',
  'EMIT_PARTICLES'
]);

export const DEFAULT_FRAME_COUNT = 16;

function stageToFrameEventType(stage, vfxBurst = false) {
  if (stage === 'telegraph_peak') return 'SPAWN_TELEGRAPH';
  if (stage === 'active_strike') return 'FIRE_SOCKET';
  if (stage === 'follow_through') return 'HITBOX_ACTIVE';
  if (stage === 'windup' && vfxBurst) return 'EMIT_PARTICLES';
  return 'EMIT_PARTICLES';
}

function frameEventTypeToStage(type) {
  if (type === 'SPAWN_TELEGRAPH') return 'telegraph_peak';
  if (type === 'FIRE_SOCKET') return 'active_strike';
  if (type === 'HITBOX_ACTIVE') return 'follow_through';
  if (type === 'SFX_TRIGGER' || type === 'EMIT_PARTICLES') return 'windup';
  return 'windup';
}

const THREE_INTERP_MAP = Object.freeze({
  STEP: THREE.InterpolateDiscrete,
  LINEAR: THREE.InterpolateLinear,
  CUBICSPLINE: THREE.InterpolateSmooth
});

function eulerArrayToQuatArray(eulerArr) {
  const q = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(eulerArr[0] || 0, eulerArr[1] || 0, eulerArr[2] || 0, 'XYZ')
  );
  return [q.x, q.y, q.z, q.w];
}

/**
 * Normalizes a timeline clip object supporting multiple tracks, interpolation modes,
 * attack-stage event markers, root motion curves, and loop rules.
 */
export function normalizeForgeAnimationClip(raw = {}) {
  const frameCount = Math.max(2, Math.min(64, Math.round(Number(raw.frameCount) || DEFAULT_FRAME_COUNT)));
  const duration = Math.max(0.05, Number(raw.duration) || (raw.fps ? frameCount / Math.max(1, Number(raw.fps)) : 1.2));
  const fps = Math.max(1, Math.min(60, Number(raw.fps) || Number((frameCount / duration).toFixed(2))));
  const maxFrameIdx = frameCount - 1;

  const frameToTime = (f) => Number(((Math.max(0, Math.min(maxFrameIdx, Math.round(Number(f) || 0))) / Math.max(1, maxFrameIdx)) * duration).toFixed(4));
  const timeToFrame = (t) => Math.max(0, Math.min(maxFrameIdx, Math.round((Math.max(0, Math.min(duration, Number(t) || 0)) / duration) * maxFrameIdx)));

  const tracks = Array.isArray(raw.tracks)
    ? raw.tracks.map((tr) => ({
        boneName: tr.boneName || 'pelvis',
        property: tr.property || 'rotation', // 'rotation' | 'quaternion' | 'position' | 'scale' | 'morphTargetInfluences'
        interpolation: INTERPOLATION_MODES[tr.interpolation] || INTERPOLATION_MODES.LINEAR,
        keyframes: Array.isArray(tr.keyframes)
          ? [...tr.keyframes]
              .map((kf) => ({
                time: Math.max(0, Math.min(duration, Number(kf.time) || 0)),
                value: Array.isArray(kf.value) ? kf.value.map(Number) : [Number(kf.value) || 0]
              }))
              .sort((a, b) => a.time - b.time)
          : []
      }))
    : [];

  const legacyEvents = Array.isArray(raw.events)
    ? [...raw.events]
        .map((ev) => {
          const time = Number.isFinite(Number(ev.time))
            ? Math.max(0, Math.min(duration, Number(ev.time)))
            : frameToTime(ev.frame ?? 0);
          return {
            time,
            frame: Number.isFinite(Number(ev.frame))
              ? Math.max(0, Math.min(maxFrameIdx, Math.round(Number(ev.frame))))
              : timeToFrame(time),
            stage: ATTACK_STAGE_MARKERS.includes(ev.stage) ? ev.stage : 'windup',
            label: String(ev.label || ev.stage || 'event'),
            vfxBurst: !!ev.vfxBurst
          };
        })
        .sort((a, b) => a.time - b.time)
    : [];

  const frameEvents = Array.isArray(raw.frameEvents)
    ? [...raw.frameEvents]
        .map((fe, idx) => {
          const frame = Number.isFinite(Number(fe.frame))
            ? Math.max(0, Math.min(maxFrameIdx, Math.round(Number(fe.frame))))
            : timeToFrame(fe.time ?? 0);
          const time = frameToTime(frame);
          const type = FRAME_EVENT_TYPES.includes(fe.type) ? fe.type : 'SPAWN_TELEGRAPH';
          return {
            id: String(fe.id || `fe_${frame}_${idx}`),
            frame,
            time,
            type,
            socket: String(fe.socket || (type === 'FIRE_SOCKET' || type === 'EMIT_PARTICLES' ? 'WEAPON_TIP_R' : 'GROUND_ANCHOR')),
            label: String(fe.label || type),
            params: fe.params && typeof fe.params === 'object' && !Array.isArray(fe.params)
              ? JSON.parse(JSON.stringify(fe.params))
              : {}
          };
        })
        .sort((a, b) => a.frame - b.frame)
    : legacyEvents.map((ev, idx) => {
        const type = stageToFrameEventType(ev.stage, ev.vfxBurst);
        return {
          id: `fe_leg_${ev.frame}_${idx}`,
          frame: ev.frame,
          time: ev.time,
          type,
          socket: type === 'FIRE_SOCKET' || type === 'EMIT_PARTICLES' ? 'WEAPON_TIP_R' : 'GROUND_ANCHOR',
          label: ev.label,
          params: ev.vfxBurst ? { vfxBurst: true } : {}
        };
      });

  // Ensure legacy `events` stays synchronized when only `frameEvents` was provided
  const events = legacyEvents.length > 0
    ? legacyEvents
    : frameEvents.map((fe) => ({
        time: fe.time,
        frame: fe.frame,
        stage: frameEventTypeToStage(fe.type),
        label: fe.label,
        vfxBurst: fe.type === 'EMIT_PARTICLES' || fe.type === 'FIRE_SOCKET'
      }));

  const rootMotion = Array.isArray(raw.rootMotion)
    ? [...raw.rootMotion]
        .map((rm) => ({
          time: Math.max(0, Math.min(duration, Number(rm.time) || 0)),
          delta: Array.isArray(rm.delta) ? rm.delta.slice(0, 3).map(Number) : [0, 0, 0]
        }))
        .sort((a, b) => a.time - b.time)
    : [];

  return {
    id: String(raw.id || `clip_${Date.now()}`),
    label: String(raw.label || raw.id || 'Untitled Clip'),
    category: raw.category || 'attack',
    frameCount,
    fps,
    duration,
    loopMode: raw.loopMode === 'repeat' || raw.loopMode === 'pingpong' ? raw.loopMode : 'once',
    tracks,
    events,
    frameEvents,
    rootMotion
  };
}

/**
 * Author-friendly helper converting compact `{ boneName: [rx, ry, rz] }` pose keyframes
 * into a normalized `ForgeAnimationClip`.
 */
export function buildClipFromPoseKeyframes(spec) {
  const duration = spec.duration ?? 1.0;
  const poses = spec.keyframes || []; // [{ time, bones: { boneName: { rot, pos, scale } }, rootDelta }]
  const trackMap = new Map();
  const rootMotion = [];

  for (const kf of poses) {
    const t = Math.max(0, Math.min(duration, Number(kf.time) || 0));
    if (kf.rootDelta) {
      rootMotion.push({ time: t, delta: kf.rootDelta });
    }
    for (const [boneName, val] of Object.entries(kf.bones || {})) {
      if (val.rot) {
        const key = `${boneName}:rotation`;
        if (!trackMap.has(key)) {
          trackMap.set(key, {
            boneName,
            property: 'rotation',
            interpolation: spec.interpolation || INTERPOLATION_MODES.LINEAR,
            keyframes: []
          });
        }
        trackMap.get(key).keyframes.push({ time: t, value: val.rot });
      }
      if (val.pos) {
        const key = `${boneName}:position`;
        if (!trackMap.has(key)) {
          trackMap.set(key, {
            boneName,
            property: 'position',
            interpolation: spec.interpolation || INTERPOLATION_MODES.LINEAR,
            keyframes: []
          });
        }
        trackMap.get(key).keyframes.push({ time: t, value: val.pos });
      }
      if (val.scale) {
        const key = `${boneName}:scale`;
        if (!trackMap.has(key)) {
          trackMap.set(key, {
            boneName,
            property: 'scale',
            interpolation: spec.interpolation || INTERPOLATION_MODES.LINEAR,
            keyframes: []
          });
        }
        trackMap.get(key).keyframes.push({ time: t, value: val.scale });
      }
    }
  }

  return normalizeForgeAnimationClip({
    id: spec.id,
    label: spec.label,
    category: spec.category || 'attack',
    duration,
    loopMode: spec.loopMode || 'once',
    tracks: Array.from(trackMap.values()),
    events: spec.events || [],
    rootMotion
  });
}

/**
 * Compiles a `ForgeAnimationClip` into a native `THREE.AnimationClip` targeting `rig.bones`
 * relative to rest pose so `THREE.AnimationMixer` drives all bones cleanly.
 */
export function compileForgeClipToThreeClip(rawClip, rig) {
  const clip = normalizeForgeAnimationClip(rawClip);
  const threeTracks = [];
  const rest = rig?.rest || {};

  for (const tr of clip.tracks) {
    const bone = rig?.bones?.[tr.boneName];
    if (!bone || tr.keyframes.length === 0) continue;
    const targetName = bone.name;
    const interp = THREE_INTERP_MAP[tr.interpolation] || THREE.InterpolateLinear;
    const times = tr.keyframes.map((k) => k.time);

    if (tr.property === 'rotation' || tr.property === 'quaternion') {
      const restEuler = rest[tr.boneName]?.rot || new THREE.Euler(0, 0, 0);
      const restQuat = new THREE.Quaternion().setFromEuler(restEuler);
      const flatVals = [];
      for (const kf of tr.keyframes) {
        if (tr.property === 'quaternion' && kf.value.length === 4) {
          flatVals.push(kf.value[0], kf.value[1], kf.value[2], kf.value[3]);
        } else {
          const deltaQ = new THREE.Quaternion(...eulerArrayToQuatArray(kf.value));
          const combined = restQuat.clone().multiply(deltaQ);
          flatVals.push(combined.x, combined.y, combined.z, combined.w);
        }
      }
      const qInterp = interp === THREE.InterpolateSmooth ? THREE.InterpolateLinear : interp;
      threeTracks.push(new THREE.QuaternionKeyframeTrack(`${targetName}.quaternion`, times, flatVals, qInterp));
    } else if (tr.property === 'position') {
      const restPos = rest[tr.boneName]?.pos || new THREE.Vector3(0, 0, 0);
      const flatVals = [];
      for (const kf of tr.keyframes) {
        flatVals.push(
          restPos.x + (kf.value[0] || 0),
          restPos.y + (kf.value[1] || 0),
          restPos.z + (kf.value[2] || 0)
        );
      }
      threeTracks.push(new THREE.VectorKeyframeTrack(`${targetName}.position`, times, flatVals, interp));
    } else if (tr.property === 'scale') {
      const restScale = rest[tr.boneName]?.scale || new THREE.Vector3(1, 1, 1);
      const flatVals = [];
      for (const kf of tr.keyframes) {
        flatVals.push(
          restScale.x * (kf.value[0] ?? 1),
          restScale.y * (kf.value[1] ?? 1),
          restScale.z * (kf.value[2] ?? 1)
        );
      }
      threeTracks.push(new THREE.VectorKeyframeTrack(`${targetName}.scale`, times, flatVals, interp));
    }
  }

  return new THREE.AnimationClip(clip.id, clip.duration, threeTracks);
}

/**
 * Evaluates secondary spring motion (hair chains, capes, wings, skirts) from root acceleration
 * and clip phase using critically damped harmonic offsets.
 */
export class SecondarySpringSolver {
  constructor() {
    this._state = new Map();
  }

  reset() {
    this._state.clear();
  }

  step(rig, dt = 1 / 60, windVec = [0, 0, -0.08], stiffness = 14.0, damping = 0.84) {
    if (!rig?.bones || !rig.rest) return;
    const secondaryBones = [
      'back_prop', 'hair_root', 'hair_mid', 'hair_tip',
      'skirt_back', 'skirt_R', 'skirt_L', 'skirt_front',
      'wing_mid_R', 'wing_tip_R', 'wing_mid_L', 'wing_tip_L',
      'tailBase', 'tailMid', 'tailTip'
    ];
    for (let i = 0; i < secondaryBones.length; i++) {
      const bName = secondaryBones[i];
      const b = rig.bones[bName];
      const r = rig.rest[bName];
      if (!b || !r) continue;

      let st = this._state.get(bName);
      if (!st) {
        st = { vx: 0, vz: 0, ox: 0, oz: 0 };
        this._state.set(bName, st);
      }

      const targetX = windVec[2] * (1 + i * 0.12);
      const targetZ = windVec[0] * (1 + i * 0.10);
      st.vx = (st.vx + (targetX - st.ox) * stiffness * dt) * Math.pow(damping, dt * 60);
      st.vz = (st.vz + (targetZ - st.oz) * stiffness * dt) * Math.pow(damping, dt * 60);
      st.ox += st.vx * dt;
      st.oz += st.vz * dt;

      b.rotation.x += st.ox;
      b.rotation.z += st.oz;
    }
  }
}

/**
 * Runtime player wrapping `THREE.AnimationMixer` + root motion + secondary springs + event dispatch.
 */
export class ForgeTimelinePlayer {
  constructor(rig) {
    this.rig = rig;
    this.mixer = new THREE.AnimationMixer(rig.rootGroup);
    this.clips = new Map();
    this.actions = new Map();
    this.activeClipId = null;
    this.activeTime = 0;
    this.activeFrame = 0;
    this.isPlaying = false;
    this._rafId = null;
    this._lastRafMs = 0;
    this.springs = new SecondarySpringSolver();
  }

  registerClip(rawClip) {
    const norm = normalizeForgeAnimationClip(rawClip);
    const threeClip = compileForgeClipToThreeClip(norm, this.rig);
    this.clips.set(norm.id, norm);
    const prevAction = this.actions.get(norm.id);
    if (prevAction) {
      prevAction.stop();
      this.mixer.uncacheClip(prevAction.getClip());
    }
    const action = this.mixer.clipAction(threeClip);
    if (norm.loopMode === 'repeat') action.setLoop(THREE.LoopRepeat, Infinity);
    else if (norm.loopMode === 'pingpong') action.setLoop(THREE.LoopPingPong, Infinity);
    else {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    this.actions.set(norm.id, action);
    return norm;
  }

  play(clipId, crossfadeSec = 0.12) {
    const action = this.actions.get(clipId);
    if (!action) throw new Error(`ForgeTimelinePlayer.play: unregistered clip "${clipId}"`);
    for (const [id, act] of this.actions.entries()) {
      if (id !== clipId && act.isRunning()) act.fadeOut(crossfadeSec);
    }
    this.activeClipId = clipId;
    this.activeTime = 0;
    action.reset().fadeIn(crossfadeSec).play();
    return action;
  }

  seek(clipId, timeSec, opts = {}) {
    const norm = this.clips.get(clipId);
    const action = this.actions.get(clipId);
    if (!norm || !action) throw new Error(`ForgeTimelinePlayer.seek: unregistered clip "${clipId}"`);

    resetRigPose(this.rig);
    for (const act of this.actions.values()) act.stop();

    const clampedT = Math.max(0, Math.min(norm.duration, Number(timeSec) || 0));
    action.enabled = true;
    action.weight = 1.0;
    action.play();
    this.mixer.setTime(clampedT);
    this.activeClipId = clipId;
    this.activeTime = clampedT;

    // Sample rootMotion curve if enabled
    if (opts.applyRootMotion !== false && norm.rootMotion.length > 0 && this.rig.bones.pelvis) {
      const rm = sampleCurveVec3(norm.rootMotion, clampedT);
      this.rig.bones.pelvis.position.x += rm[0];
      this.rig.bones.pelvis.position.y += rm[1];
      this.rig.bones.pelvis.position.z += rm[2];
    }

    if (opts.enforceLimits !== false) {
      enforceRigJointLimits(this.rig);
    }
    if (opts.applySprings) {
      this.springs.step(this.rig, 1 / 60, [0, 0, -0.10]);
    }

    syncRigBonesToSkeleton(this.rig, 'groups_to_skeleton');

    const maxFrameIdx = Math.max(1, (norm.frameCount || DEFAULT_FRAME_COUNT) - 1);
    const frame = Math.max(0, Math.min(maxFrameIdx, Math.round((clampedT / norm.duration) * maxFrameIdx)));
    this.activeFrame = frame;

    const activeEvents = norm.events.filter((e) => Math.abs(e.time - clampedT) <= (opts.eventWindowSec ?? 0.08));
    const activeFrameEvents = (norm.frameEvents || []).filter((fe) => fe.frame === frame);
    return { clipId, time: clampedT, frame, frameCount: norm.frameCount || DEFAULT_FRAME_COUNT, activeEvents, activeFrameEvents };
  }

  seekFrame(clipId, frameIdx, opts = {}) {
    const norm = this.clips.get(clipId);
    if (!norm) throw new Error(`ForgeTimelinePlayer.seekFrame: unregistered clip "${clipId}"`);
    const frameCount = norm.frameCount || DEFAULT_FRAME_COUNT;
    const clampedFrame = Math.max(0, Math.min(frameCount - 1, Math.round(Number(frameIdx) || 0)));
    const timeSec = (clampedFrame / Math.max(1, frameCount - 1)) * norm.duration;
    const res = this.seek(clipId, timeSec, opts);
    this.activeFrame = clampedFrame;
    return {
      ...res,
      frame: clampedFrame,
      frameCount,
      activeFrameEvents: (norm.frameEvents || []).filter((fe) => fe.frame === clampedFrame)
    };
  }

  playLoop(clipId, onFrame = null, opts = {}) {
    const norm = this.clips.get(clipId);
    if (!norm) throw new Error(`ForgeTimelinePlayer.playLoop: unregistered clip "${clipId}"`);
    this.pause();
    this.activeClipId = clipId;
    this.isPlaying = true;
    this._lastRafMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let elapsed = Number.isFinite(opts.startTimeSec) ? opts.startTimeSec : (this.activeTime >= norm.duration ? 0 : this.activeTime);
    let lastDispatchedFrame = -1;

    const step = (nowMs) => {
      if (!this.isPlaying) return;
      const dt = Math.max(0, Math.min(0.1, (nowMs - this._lastRafMs) / 1000));
      this._lastRafMs = nowMs;
      const speed = Number(opts.speed) || 1;
      elapsed += dt * speed;
      if (elapsed > norm.duration) {
        if (opts.loop !== false) {
          elapsed = elapsed % norm.duration;
          lastDispatchedFrame = -1;
        } else {
          elapsed = norm.duration;
          this.isPlaying = false;
        }
      }
      const res = this.seek(clipId, elapsed, opts);
      const isNewFrame = res.frame !== lastDispatchedFrame;
      lastDispatchedFrame = res.frame;
      if (typeof onFrame === 'function') {
        onFrame({ ...res, isNewFrame });
      }
      if (this.isPlaying && typeof requestAnimationFrame === 'function') {
        this._rafId = requestAnimationFrame(step);
      }
    };

    if (typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(step);
    }
    return this;
  }

  pause() {
    this.isPlaying = false;
    if (this._rafId != null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
    }
    this._rafId = null;
  }

  dispose() {
    this.pause();
    this.mixer.stopAllAction();
    this.actions.clear();
    this.clips.clear();
  }
}

function sampleCurveVec3(points, t) {
  if (!points.length) return [0, 0, 0];
  if (t <= points[0].time) return points[0].delta.slice();
  if (t >= points[points.length - 1].time) return points[points.length - 1].delta.slice();
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (t >= a.time && t <= b.time) {
      const span = Math.max(1e-6, b.time - a.time);
      const u = (t - a.time) / span;
      return [
        a.delta[0] + (b.delta[0] - a.delta[0]) * u,
        a.delta[1] + (b.delta[1] - a.delta[1]) * u,
        a.delta[2] + (b.delta[2] - a.delta[2]) * u
      ];
    }
  }
  return [0, 0, 0];
}

/**
 * Samples the 3D world-space trajectory arc of any socket (e.g. `WEAPON_TIP_R`, `WEAPON_SOCKET_R`)
 * across a clip for weapon trail curves and swing-hitbox telemetry.
 */
export function sampleSocketArcTrajectory(rig, rawClip, socketName = 'WEAPON_TIP_R', samples = 12) {
  const player = new ForgeTimelinePlayer(rig);
  const clip = player.registerClip(rawClip);
  const socket = rig.sockets?.[socketName];
  if (!socket) {
    player.dispose();
    throw new Error(`sampleSocketArcTrajectory: missing socket "${socketName}"`);
  }
  const arc = [];
  const tmp = new THREE.Vector3();
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * clip.duration;
    player.seek(clip.id, t);
    tmp.setFromMatrixPosition(socket.matrixWorld);
    arc.push({
      t: Number(t.toFixed(4)),
      pos: [Number(tmp.x.toFixed(4)), Number(tmp.y.toFixed(4)), Number(tmp.z.toFixed(4))]
    });
  }
  player.dispose();
  resetRigPose(rig);
  syncRigBonesToSkeleton(rig, 'groups_to_skeleton');
  return arc;
}

/**
 * Built-in Pose Library snapshots (editable/extensible at runtime).
 */
export const POSE_LIBRARY = {
  neutral_guard: {
    id: 'neutral_guard',
    label: 'Neutral Combat Guard',
    bones: {
      upper_arm_R: { rot: [-0.36, 0.14, -0.18] },
      forearm_R: { rot: [-0.72, 0, 0] },
      upper_arm_L: { rot: [-0.28, -0.12, 0.18] },
      forearm_L: { rot: [-0.54, 0, 0] }
    }
  },
  high_overhead_windup: {
    id: 'high_overhead_windup',
    label: 'High Overhead Cleave Windup',
    bones: {
      spine: { rot: [-0.18, -0.42, 0.08] },
      chest: { rot: [-0.22, -0.48, 0.10] },
      upper_arm_R: { rot: [-2.35, -0.35, -0.45] },
      forearm_R: { rot: [-0.85, 0, 0] },
      upper_arm_L: { rot: [-1.75, 0.42, 0.35] },
      forearm_L: { rot: [-0.65, 0, 0] },
      thigh_R: { rot: [0.22, 0, -0.12] },
      thigh_L: { rot: [-0.34, 0, 0.12] }
    }
  },
  low_crouched_thrust_windup: {
    id: 'low_crouched_thrust_windup',
    label: 'Low Coiled Thrust Windup',
    bones: {
      pelvis: { pos: [0, -0.14, -0.12], rot: [0.28, -0.62, 0] },
      spine: { rot: [0.34, -0.35, -0.06] },
      chest: { rot: [0.26, -0.28, -0.06] },
      upper_arm_R: { rot: [0.68, 0.32, -0.28] },
      forearm_R: { rot: [-1.42, 0, 0] },
      hand_R: { rot: [0.85, 0, 0] },
      upper_arm_L: { rot: [-0.95, 0.30, 0.55] },
      forearm_L: { rot: [-0.40, 0, 0] },
      thigh_R: { rot: [-0.62, 0, -0.14] },
      calf_R: { rot: [0.95, 0, 0] },
      thigh_L: { rot: [0.42, 0, 0.14] },
      calf_L: { rot: [0.35, 0, 0] }
    }
  }
};

export function applyLibraryPoseToRig(rig, poseId) {
  const pose = POSE_LIBRARY[poseId];
  if (!pose) throw new Error(`applyLibraryPoseToRig: unknown pose "${poseId}"`);
  resetRigPose(rig);
  for (const [bName, val] of Object.entries(pose.bones || {})) {
    const b = rig.bones?.[bName];
    if (!b) continue;
    if (val.pos) {
      b.position.x += val.pos[0] || 0;
      b.position.y += val.pos[1] || 0;
      b.position.z += val.pos[2] || 0;
    }
    if (val.rot) {
      b.rotation.x += val.rot[0] || 0;
      b.rotation.y += val.rot[1] || 0;
      b.rotation.z += val.rot[2] || 0;
    }
  }
  enforceRigJointLimits(rig);
  syncRigBonesToSkeleton(rig, 'groups_to_skeleton');
}

/**
 * Calibration-ready 7+ distinct boss attack clips (`attack_1_cleave_windup` through `attack_7_ultimate_ohk`).
 */
export const DEFAULT_7_ATTACK_BOSS_CLIPS = [
  buildClipFromPoseKeyframes({
    id: 'attack_1_cleave_windup',
    label: 'Attack 1 — High Overhead Cleave',
    duration: 1.10,
    interpolation: INTERPOLATION_MODES.CUBICSPLINE,
    events: [
      { time: 0.05, stage: 'windup', label: 'Raise greatsword high' },
      { time: 0.45, stage: 'telegraph_peak', label: 'Apex gleam telegraph', vfxBurst: true },
      { time: 0.65, stage: 'active_strike', label: 'Downward vertical cleave', vfxBurst: true },
      { time: 0.86, stage: 'follow_through', label: 'Blade impact crater' },
      { time: 1.05, stage: 'recovery', label: 'Return to guard' }
    ],
    keyframes: [
      { time: 0.0, bones: POSE_LIBRARY.neutral_guard.bones, rootDelta: [0, 0, 0] },
      { time: 0.45, bones: POSE_LIBRARY.high_overhead_windup.bones, rootDelta: [0, 0.04, -0.10] },
      {
        time: 0.65,
        rootDelta: [0, -0.08, 0.34],
        bones: {
          spine: { rot: [0.42, 0.38, -0.06] },
          chest: { rot: [0.36, 0.44, -0.08] },
          upper_arm_R: { rot: [-0.22, 0.28, -0.12] },
          forearm_R: { rot: [-0.25, 0, 0] },
          upper_arm_L: { rot: [-0.18, -0.18, 0.25] }
        }
      },
      { time: 1.10, bones: POSE_LIBRARY.neutral_guard.bones, rootDelta: [0, 0, 0] }
    ]
  }),
  buildClipFromPoseKeyframes({
    id: 'attack_2_thrust_windup',
    label: 'Attack 2 — Low Coiled Piercing Thrust',
    duration: 0.95,
    interpolation: INTERPOLATION_MODES.LINEAR,
    events: [
      { time: 0.05, stage: 'windup', label: 'Drop stance & chamber point' },
      { time: 0.42, stage: 'telegraph_peak', label: 'Coiled spear point gleam', vfxBurst: true },
      { time: 0.60, stage: 'active_strike', label: 'Explosive linear pierce', vfxBurst: true },
      { time: 0.78, stage: 'follow_through', label: 'Full extension reach' },
      { time: 0.95, stage: 'recovery', label: 'Snap back to guard' }
    ],
    keyframes: [
      { time: 0.0, bones: POSE_LIBRARY.neutral_guard.bones, rootDelta: [0, 0, 0] },
      { time: 0.42, bones: POSE_LIBRARY.low_crouched_thrust_windup.bones, rootDelta: [0, -0.12, -0.16] },
      {
        time: 0.60,
        rootDelta: [0, -0.04, 0.56],
        bones: {
          spine: { rot: [0.32, 0.55, 0] },
          chest: { rot: [0.24, 0.52, 0] },
          upper_arm_R: { rot: [-1.42, -0.08, -0.05] },
          forearm_R: { rot: [-0.05, 0, 0] },
          hand_R: { rot: [1.05, 0, 0] },
          upper_arm_L: { rot: [0.45, -0.25, 0.45] }
        }
      },
      { time: 0.95, bones: POSE_LIBRARY.neutral_guard.bones, rootDelta: [0, 0, 0] }
    ]
  }),
  buildClipFromPoseKeyframes({
    id: 'attack_3_sweep',
    label: 'Attack 3 — Wide Horizontal Crescent Sweep',
    duration: 1.05,
    events: [
      { time: 0.38, stage: 'telegraph_peak', label: 'Rear cross-body coil', vfxBurst: true },
      { time: 0.62, stage: 'active_strike', label: '220deg horizontal arc', vfxBurst: true },
      { time: 0.98, stage: 'recovery', label: 'Recover balance' }
    ],
    keyframes: [
      { time: 0.0, bones: POSE_LIBRARY.neutral_guard.bones },
      {
        time: 0.38,
        bones: {
          spine: { rot: [0.12, 0.72, 0] },
          upper_arm_R: { rot: [-1.15, -0.85, -1.15] },
          forearm_R: { rot: [-0.35, 0, 0] }
        }
      },
      {
        time: 0.62,
        bones: {
          spine: { rot: [0.18, -0.78, 0] },
          upper_arm_R: { rot: [-1.25, 0.85, 0.55] },
          forearm_R: { rot: [-0.15, 0, 0] }
        }
      },
      { time: 1.05, bones: POSE_LIBRARY.neutral_guard.bones }
    ]
  }),
  buildClipFromPoseKeyframes({
    id: 'attack_4_slam',
    label: 'Attack 4 — Aerial Vault & Ground Slam',
    duration: 1.30,
    events: [
      { time: 0.45, stage: 'telegraph_peak', label: 'Airborne peak', vfxBurst: true },
      { time: 0.78, stage: 'active_strike', label: 'Shockwave ground impact', vfxBurst: true }
    ],
    keyframes: [
      { time: 0.0, bones: POSE_LIBRARY.neutral_guard.bones, rootDelta: [0, 0, 0] },
      { time: 0.45, bones: POSE_LIBRARY.high_overhead_windup.bones, rootDelta: [0, 0.42, 0.12] },
      {
        time: 0.78,
        rootDelta: [0, -0.18, 0.40],
        bones: {
          spine: { rot: [0.65, 0, 0] },
          upper_arm_R: { rot: [-0.45, 0, -0.12] },
          upper_arm_L: { rot: [-0.45, 0, 0.12] },
          thigh_R: { rot: [-0.72, 0, -0.14] },
          calf_R: { rot: [1.15, 0, 0] }
        }
      },
      { time: 1.30, bones: POSE_LIBRARY.neutral_guard.bones, rootDelta: [0, 0, 0] }
    ]
  }),
  buildClipFromPoseKeyframes({
    id: 'attack_5_dash_lunge',
    label: 'Attack 5 — Blink Dash Cross-Slash',
    duration: 0.85,
    keyframes: [
      { time: 0.0, bones: POSE_LIBRARY.neutral_guard.bones, rootDelta: [0, 0, 0] },
      { time: 0.30, bones: POSE_LIBRARY.low_crouched_thrust_windup.bones, rootDelta: [0, -0.10, -0.18] },
      { time: 0.55, bones: { chest: { rot: [0.35, 0.65, 0] }, upper_arm_R: { rot: [-1.1, 0.6, -0.8] } }, rootDelta: [0, 0.02, 0.72] },
      { time: 0.85, bones: POSE_LIBRARY.neutral_guard.bones, rootDelta: [0, 0, 0.55] }
    ]
  }),
  buildClipFromPoseKeyframes({
    id: 'attack_6_arcane_cast',
    label: 'Attack 6 — Arcane Sigil Barrage Cast',
    duration: 1.15,
    keyframes: [
      { time: 0.0, bones: POSE_LIBRARY.neutral_guard.bones },
      { time: 0.45, bones: { chest: { rot: [-0.18, 0, 0] }, upper_arm_L: { rot: [-1.85, -0.25, 0.45] }, upper_arm_R: { rot: [-1.45, 0.25, -0.45] } } },
      { time: 0.75, bones: { chest: { rot: [0.22, 0, 0] }, upper_arm_L: { rot: [-1.35, 0, 0.12] }, forearm_L: { rot: [-0.08, 0, 0] } } },
      { time: 1.15, bones: POSE_LIBRARY.neutral_guard.bones }
    ]
  }),
  buildClipFromPoseKeyframes({
    id: 'attack_7_ultimate_ohk',
    label: 'Attack 7 — Sovereign Cataclysm Finisher',
    duration: 1.60,
    events: [
      { time: 0.65, stage: 'telegraph_peak', label: 'Cataclysmic charge zenith', vfxBurst: true },
      { time: 0.95, stage: 'active_strike', label: 'Decisive domain cleave', vfxBurst: true },
      { time: 1.45, stage: 'recovery', label: 'Sovereign stance reset' }
    ],
    keyframes: [
      { time: 0.0, bones: POSE_LIBRARY.neutral_guard.bones, rootDelta: [0, 0, 0] },
      {
        time: 0.65,
        rootDelta: [0, 0.28, -0.16],
        bones: {
          spine: { rot: [-0.34, -0.52, 0] },
          chest: { rot: [-0.28, -0.48, 0] },
          upper_arm_R: { rot: [-2.65, -0.25, -0.55] },
          upper_arm_L: { rot: [-2.45, 0.25, 0.55] }
        }
      },
      {
        time: 0.95,
        rootDelta: [0, -0.08, 0.62],
        bones: {
          spine: { rot: [0.58, 0.55, 0] },
          upper_arm_R: { rot: [-0.32, 0.42, -0.22] },
          upper_arm_L: { rot: [-0.85, -0.45, 0.55] }
        }
      },
      { time: 1.60, bones: POSE_LIBRARY.neutral_guard.bones, rootDelta: [0, 0, 0] }
    ]
  })
];
