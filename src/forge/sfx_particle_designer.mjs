/**
 * KIZUNA — Procedural SFX & Grid-Locked Particle Designer Panel (Pillar B)
 *
 * Mounts inside KIZUNA_CHARACTER_FORGE.html alongside the Visual Attack Dope Sheet.
 * Reuses KizunaAudioEngine.playSynthPatch() (no second audio engine) and the 38°
 * projection contract (FLOOR_SQUASH = 0.6157, HEIGHT_SCALE = 0.7880) with gridSnapPx
 * texel quantization (0 ctx.filter, 0 shadowBlur).
 */

import { FLOOR_SQUASH, HEIGHT_SCALE } from '../shared/projection_38deg.mjs';
import {
  DEFAULT_CUSTOM_SFX_PATCHES,
  NOISE_BUFFER_TYPES,
  normalizeSynthPatchSpec,
} from '../game/audio_engine.mjs';
import {
  DEFAULT_CUSTOM_PARTICLE_PRESETS,
  PARTICLE_MODES,
} from '../game/combat_engine.mjs';
import { DOPE_SHEET_SOCKETS } from './attack_dope_sheet.mjs';

const PARTICLE_BEHAVIORS = Object.freeze([
  'inward_windup',
  'ground_burn',
  'dust_wake',
  'radial_shatter',
  'ballistic',
]);

const WAVEFORMS = Object.freeze(['sawtooth', 'triangle', 'sine', 'square']);
const FILTER_TYPES = Object.freeze(['bandpass', 'lowpass', 'highpass', 'notch', 'peaking']);

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clampN(v, lo, hi, fb) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fb;
}

export function createDefaultCustomParticles(existing = null) {
  const out = {};
  for (const [k, v] of Object.entries(DEFAULT_CUSTOM_PARTICLE_PRESETS)) {
    out[k] = structuredClone(v);
  }
  if (existing && typeof existing === 'object') {
    for (const [k, v] of Object.entries(existing)) {
      if (v && typeof v === 'object') out[k] = { ...(out[k] || {}), ...structuredClone(v), id: k };
    }
  }
  return out;
}

export function createDefaultCustomSfx(existing = null) {
  const out = {};
  for (const [k, v] of Object.entries(DEFAULT_CUSTOM_SFX_PATCHES)) {
    out[k] = normalizeSynthPatchSpec(v, k);
  }
  if (existing && typeof existing === 'object') {
    for (const [k, v] of Object.entries(existing)) {
      if (v && typeof v === 'object') out[k] = normalizeSynthPatchSpec(v, k);
    }
  }
  return out;
}

/**
 * Mounts the compact Particles & SFX Designer panel into `containerEl`.
 */
export function mountSfxParticleDesigner(containerEl, opts = {}) {
  if (!containerEl) return null;

  let particles = createDefaultCustomParticles(opts.initialParticles);
  let sfxPatches = createDefaultCustomSfx(opts.initialSfx);
  let bgmMotif = {
    enabled: Boolean(opts.initialBgmMotif?.enabled),
    bpm: clampN(opts.initialBgmMotif?.bpm, 70, 210, 128),
    waveform: WAVEFORMS.includes(opts.initialBgmMotif?.waveform) ? opts.initialBgmMotif.waveform : 'square',
    phase2PitchMult: clampN(opts.initialBgmMotif?.phase2PitchMult, 0.75, 1.5, 1.122),
    steps: Array.isArray(opts.initialBgmMotif?.steps) && opts.initialBgmMotif.steps.length === 8
      ? opts.initialBgmMotif.steps.map((h) => Math.round(clampN(h, 0, 1400, 0)))
      : [220, 0, 262, 294, 330, 0, 294, 247],
  };
  let activeParticleId = Object.keys(particles)[0] || 'windup_inward_ember';
  let activeSfxId = Object.keys(sfxPatches)[0] || 'sfx_riser_flame';

  // Local fixed-size preview burst pool (zero hot-loop GC)
  const previewPool = Array.from({ length: 64 }, () => ({
    active: false, x: 0, y: 0, vx: 0, vy: 0, wz: 0, vz: 0,
    gravity: 0, gridSnapPx: 4, mode: 0, targetX: 0, targetY: 0, targetZ: 0,
    glyph: '*', colorHex: '#f97316', life: 0, maxLife: 20, drag: 0.92,
  }));
  let rafId = null;

  const emitChange = (kind, action, detail) => {
    if (typeof opts.onChange === 'function') {
      opts.onChange({
        customParticles: structuredClone(particles),
        customSfx: structuredClone(sfxPatches),
        customBgmMotif: structuredClone(bgmMotif),
        kind,
        action,
        detail,
      });
    }
  };

  function triggerPreviewBurst(presetId = activeParticleId) {
    const spec = particles[presetId] || particles[activeParticleId];
    if (!spec) return 0;
    const cv = containerEl.querySelector('#sfxPartPreviewCanvas');
    const ox = (cv?.width || 240) * 0.5;
    const oy = ((cv?.height || 96) * 0.68) / FLOOR_SQUASH;
    const modeMap = {
      ballistic: PARTICLE_MODES.BALLISTIC,
      inward_windup: PARTICLE_MODES.INWARD_WINDUP,
      ground_burn: PARTICLE_MODES.GROUND_BURN,
      dust_wake: PARTICLE_MODES.DUST_WAKE,
      radial_shatter: PARTICLE_MODES.RADIAL_SHATTER,
    };
    const mode = modeMap[spec.behavior] ?? PARTICLE_MODES.BALLISTIC;
    const count = Math.max(1, Math.min(32, Math.round(Number(spec.count) || 14)));
    const rad = Math.max(8, Number(spec.radiusPx) || 40);
    const life = Math.max(6, Math.min(60, Math.round(Number(spec.lifeFrames) || 20)));
    const glyphs = Array.isArray(spec.glyphs) && spec.glyphs.length ? spec.glyphs : ['✦', '*', '+'];
    const wzBase = Number(spec.wzBase) || 0;
    const vzMin = Number(spec.vzMin ?? 0.2);
    const vzMax = Number(spec.vzMax ?? 1.4);
    const gravity = Number(spec.gravity ?? 0.08);
    const snap = Math.max(0, Math.min(16, Math.round(Number(spec.gridSnapPx ?? 4))));

    let spawned = 0;
    for (let i = 0; i < count; i++) {
      const pt = previewPool.find((p) => !p.active);
      if (!pt) break;
      const ang = (Math.PI * 2 * i) / count;
      pt.active = true;
      pt.life = 0;
      pt.maxLife = life;
      pt.mode = mode;
      pt.gridSnapPx = snap;
      pt.gravity = gravity;
      pt.glyph = glyphs[i % glyphs.length];
      pt.colorHex = i % 2 === 0 ? (spec.colorHex || '#f97316') : (spec.secondaryHex || '#fef08a');
      pt.targetX = ox;
      pt.targetY = oy;
      pt.targetZ = wzBase;
      pt.vz = vzMin + ((i % 5) / 4) * Math.max(0.05, vzMax - vzMin);
      pt.drag = mode === PARTICLE_MODES.INWARD_WINDUP ? 0.96 : 0.91;

      if (mode === PARTICLE_MODES.INWARD_WINDUP) {
        pt.x = ox + Math.cos(ang) * rad;
        pt.y = oy + Math.sin(ang) * rad;
        pt.wz = wzBase;
        pt.vx = ((ox - pt.x) / life) * 0.9;
        pt.vy = ((oy - pt.y) / life) * 0.9;
      } else if (mode === PARTICLE_MODES.GROUND_BURN) {
        const d = rad * (0.3 + (i % 4) * 0.2);
        pt.x = ox + Math.cos(ang) * d;
        pt.y = oy + Math.sin(ang) * d;
        pt.wz = 0;
        pt.vx = Math.cos(ang) * 0.35;
        pt.vy = Math.sin(ang) * 0.35;
      } else {
        const sp = 1.6 + (i % 4) * 0.65;
        pt.x = ox;
        pt.y = oy;
        pt.wz = mode === PARTICLE_MODES.DUST_WAKE ? 0 : wzBase;
        pt.vx = Math.cos(ang) * sp;
        pt.vy = Math.sin(ang) * sp;
      }
      spawned++;
    }
    startPreviewAnim();
    return spawned;
  }

  function drawPreviewFrame() {
    const cv = containerEl.querySelector('#sfxPartPreviewCanvas');
    if (!cv) { rafId = null; return; }
    const ctx = cv.getContext('2d');
    const W = cv.width;
    const H = cv.height;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, W, H);

    const spec = particles[activeParticleId];
    const snap = Math.max(2, Number(spec?.gridSnapPx) || 4);
    ctx.strokeStyle = 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1;
    const gxStep = Math.max(8, snap * 4);
    const gyStep = Math.max(6, Math.round(gxStep * FLOOR_SQUASH));
    for (let x = 0; x < W; x += gxStep) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += gyStep) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Socket anchor crosshair
    const ox = W * 0.5;
    const oySy = H * 0.68;
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
    ctx.beginPath();
    ctx.ellipse(ox, oySy, 14, 14 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '700 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let anyActive = false;
    for (let i = 0; i < previewPool.length; i++) {
      const pt = previewPool[i];
      if (!pt.active) continue;
      anyActive = true;
      pt.life++;
      if (pt.life >= pt.maxLife) { pt.active = false; continue; }
      if (pt.mode === PARTICLE_MODES.INWARD_WINDUP) {
        pt.vx += (pt.targetX - pt.x) * 0.035;
        pt.vy += (pt.targetY - pt.y) * 0.035;
        pt.vz += (pt.targetZ - pt.wz) * 0.03;
      }
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.wz = Math.max(0, pt.wz + pt.vz);
      if (pt.gravity) {
        pt.vz -= pt.gravity;
        if (pt.wz <= 0) { pt.wz = 0; pt.vz = Math.abs(pt.vz) * 0.35; }
      }
      pt.vx *= pt.drag;
      pt.vy *= pt.drag;

      const rawSx = pt.x;
      const rawSy = pt.y * FLOOR_SQUASH - pt.wz * HEIGHT_SCALE;
      const g = pt.gridSnapPx > 1 ? pt.gridSnapPx : 0;
      const sx = g ? Math.round(rawSx / g) * g : rawSx;
      const sy = g ? Math.round(rawSy / g) * g : rawSy;
      ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.fillStyle = pt.colorHex;
      ctx.fillText(pt.glyph || '*', sx, sy);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 9.5px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`GRID LOCK: ${spec?.gridSnapPx || 0}px | SQUASH: ${FLOOR_SQUASH.toFixed(4)}`, 6, 12);

    if (anyActive && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(drawPreviewFrame);
    } else {
      rafId = null;
    }
  }

  function startPreviewAnim() {
    if (rafId != null) return;
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(drawPreviewFrame);
    } else {
      drawPreviewFrame();
    }
  }

  function render() {
    const pSpec = particles[activeParticleId] || Object.values(particles)[0];
    const sSpec = sfxPatches[activeSfxId] || Object.values(sfxPatches)[0];

    containerEl.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;border-top:1px solid rgba(148,163,184,0.18);padding-top:6px;">
        <div style="background:#090d16;border:1px solid #1e293b;border-radius:5px;padding:6px;display:flex;flex-direction:column;gap:5px;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span style="font-size:10px;font-weight:700;color:#38bdf8;letter-spacing:0.05em;">GRID-LOCKED PARTICLES</span>
            <select id="partPresetSel" aria-label="Particle Preset" style="background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:3px;padding:2px 5px;font-size:10.5px;">
              ${Object.values(particles).map((p) => `<option value="${escHtml(p.id)}" ${p.id === activeParticleId ? 'selected' : ''}>${escHtml(p.label || p.id)}</option>`).join('')}
            </select>
            <button type="button" id="btnTriggerParticleBurst" class="cam-btn" style="margin-left:auto;padding:2px 8px;font-size:10.5px;">Trigger Burst</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3, minmax(0,1fr));gap:4px;font-size:10px;color:#94a3b8;">
            <label>Behavior
              <select id="partBehaviorSel" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;">
                ${PARTICLE_BEHAVIORS.map((b) => `<option value="${b}" ${b === pSpec.behavior ? 'selected' : ''}>${b}</option>`).join('')}
              </select>
            </label>
            <label>Socket
              <select id="partSocketSel" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;">
                ${DOPE_SHEET_SOCKETS.map((s) => `<option value="${s}" ${s === pSpec.socket ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </label>
            <label>Grid Lock (px)
              <input id="partGridSnapInp" type="number" min="0" max="16" step="2" value="${pSpec.gridSnapPx ?? 4}" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;" />
            </label>
            <label>Count
              <input id="partCountInp" type="number" min="2" max="36" value="${pSpec.count ?? 14}" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;" />
            </label>
            <label>Elevation wz
              <input id="partWzInp" type="number" min="0" max="96" value="${pSpec.wzBase ?? 16}" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;" />
            </label>
            <label>Primary Hex
              <input id="partColorInp" type="color" value="${pSpec.colorHex || '#f97316'}" style="width:100%;height:20px;background:#0f172a;border:1px solid #334155;border-radius:3px;" />
            </label>
          </div>
          <canvas id="sfxPartPreviewCanvas" data-testid="particle-grid-preview" width="280" height="84" style="width:100%;height:auto;display:block;border:1px solid #1e293b;border-radius:3px;"></canvas>
        </div>

        <div style="background:#090d16;border:1px solid #1e293b;border-radius:5px;padding:6px;display:flex;flex-direction:column;gap:5px;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span style="font-size:10px;font-weight:700;color:#c084fc;letter-spacing:0.05em;">PROCEDURAL SFX SYNTH</span>
            <select id="sfxPatchSel" aria-label="SFX Synth Patch" style="background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:3px;padding:2px 5px;font-size:10.5px;">
              ${Object.values(sfxPatches).map((s) => `<option value="${escHtml(s.id)}" ${s.id === activeSfxId ? 'selected' : ''}>${escHtml(s.label || s.id)}</option>`).join('')}
            </select>
            <button type="button" id="btnTestSfxPatch" class="cam-btn" style="margin-left:auto;padding:2px 8px;font-size:10.5px;">Test Sound</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3, minmax(0,1fr));gap:4px;font-size:10px;color:#94a3b8;">
            <label>Waveform
              <select id="sfxWaveSel" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;">
                ${WAVEFORMS.map((w) => `<option value="${w}" ${w === sSpec.waveform ? 'selected' : ''}>${w}</option>`).join('')}
              </select>
            </label>
            <label>Start Hz
              <input id="sfxStartHzInp" type="number" min="35" max="5000" step="10" value="${Math.round(sSpec.startFreqHz)}" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;" />
            </label>
            <label>End Hz
              <input id="sfxEndHzInp" type="number" min="35" max="5000" step="10" value="${Math.round(sSpec.endFreqHz)}" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;" />
            </label>
            <label>Filter
              <select id="sfxFilterSel" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;">
                ${FILTER_TYPES.map((f) => `<option value="${f}" ${f === sSpec.filterType ? 'selected' : ''}>${f}</option>`).join('')}
              </select>
            </label>
            <label>Noise Type
              <select id="sfxNoiseTypeSel" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;">
                ${NOISE_BUFFER_TYPES.map((n) => `<option value="${n}" ${n === sSpec.noiseType ? 'selected' : ''}>${n}</option>`).join('')}
              </select>
            </label>
            <label>Noise Mix (${Math.round((sSpec.noiseMix || 0) * 100)}%)
              <input id="sfxNoiseMixInp" type="range" min="0" max="1" step="0.05" value="${sSpec.noiseMix}" style="width:100%;" />
            </label>
            <label>Duration (s)
              <input id="sfxDurInp" type="number" min="0.05" max="2.0" step="0.02" value="${sSpec.durationSec.toFixed(2)}" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;" />
            </label>
            <label style="grid-column:span 2;display:flex;align-items:center;gap:5px;padding-top:12px;">
              <input id="sfxImpactChk" type="checkbox" ${sSpec.impactTransient?.enabled ? 'checked' : ''} />
              Impact Transient Punch (${Math.round(sSpec.impactTransient?.subFreqHz || 72)}Hz)
            </label>
          </div>
          <div style="margin-top:4px;padding-top:5px;border-top:1px solid #1e293b;display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:10px;color:#cbd5e1;">
              <label style="display:inline-flex;align-items:center;gap:4px;font-weight:700;color:#fbbf24;">
                <input id="bgmMotifEnableChk" type="checkbox" ${bgmMotif.enabled ? 'checked' : ''} />
                BOSS BGM MOTIF (8-STEP)
              </label>
              <select id="bgmWaveSel" aria-label="BGM Waveform" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:1px 4px;font-size:10px;">
                ${WAVEFORMS.map((w) => `<option value="${w}" ${w === bgmMotif.waveform ? 'selected' : ''}>${w}</option>`).join('')}
              </select>
              <label style="color:#94a3b8;">P2×<input id="bgmP2MultInp" type="number" min="0.75" max="1.5" step="0.02" value="${bgmMotif.phase2PitchMult.toFixed(2)}" style="width:46px;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:1px 3px;font-size:10px;margin-left:2px;" /></label>
              <button type="button" id="btnAuditionBgm" class="cam-btn" style="margin-left:auto;padding:2px 7px;font-size:10px;">Audition BGM</button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(8, minmax(0,1fr));gap:3px;">
              ${bgmMotif.steps.map((hz, i) => `
                <input type="number" data-bgm-step="${i}" min="0" max="1400" step="10" value="${Math.round(hz)}" title="Step ${i + 1} Hz (0 = rest)" style="width:100%;background:#0f172a;border:1px solid ${hz > 0 ? '#475569' : '#1e293b'};color:${hz > 0 ? '#fef08a' : '#64748b'};border-radius:3px;padding:2px;font-size:9.5px;text-align:center;" />
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
    drawPreviewFrame();
  }

  function bindEvents() {
    const pSpec = particles[activeParticleId];
    const sSpec = sfxPatches[activeSfxId];

    containerEl.querySelector('#partPresetSel')?.addEventListener('change', (e) => {
      activeParticleId = e.target.value;
      render();
    });
    containerEl.querySelector('#btnTriggerParticleBurst')?.addEventListener('click', () => {
      triggerPreviewBurst(activeParticleId);
    });
    containerEl.querySelector('#partBehaviorSel')?.addEventListener('change', (e) => {
      pSpec.behavior = e.target.value;
      emitChange('particle', 'particle_behavior_edit', { id: pSpec.id, behavior: pSpec.behavior });
      triggerPreviewBurst(activeParticleId);
    });
    containerEl.querySelector('#partSocketSel')?.addEventListener('change', (e) => {
      pSpec.socket = e.target.value;
      emitChange('particle', 'particle_socket_edit', { id: pSpec.id, socket: pSpec.socket });
    });
    containerEl.querySelector('#partGridSnapInp')?.addEventListener('change', (e) => {
      pSpec.gridSnapPx = Math.round(clampN(e.target.value, 0, 16, 4));
      emitChange('particle', 'particle_grid_snap_edit', { id: pSpec.id, gridSnapPx: pSpec.gridSnapPx });
      triggerPreviewBurst(activeParticleId);
    });
    containerEl.querySelector('#partCountInp')?.addEventListener('change', (e) => {
      pSpec.count = Math.round(clampN(e.target.value, 2, 36, 14));
      emitChange('particle', 'particle_count_edit', { id: pSpec.id, count: pSpec.count });
      triggerPreviewBurst(activeParticleId);
    });
    containerEl.querySelector('#partWzInp')?.addEventListener('change', (e) => {
      pSpec.wzBase = Math.round(clampN(e.target.value, 0, 96, 16));
      emitChange('particle', 'particle_elevation_edit', { id: pSpec.id, wzBase: pSpec.wzBase });
      triggerPreviewBurst(activeParticleId);
    });
    containerEl.querySelector('#partColorInp')?.addEventListener('change', (e) => {
      pSpec.colorHex = e.target.value;
      emitChange('particle', 'particle_color_edit', { id: pSpec.id, colorHex: pSpec.colorHex });
      triggerPreviewBurst(activeParticleId);
    });

    containerEl.querySelector('#sfxPatchSel')?.addEventListener('change', (e) => {
      activeSfxId = e.target.value;
      render();
    });
    containerEl.querySelector('#btnTestSfxPatch')?.addEventListener('click', () => {
      if (opts.audioEngine) {
        opts.audioEngine.unlock?.();
        opts.audioEngine.playSynthPatch(sfxPatches[activeSfxId], { priority: true, throttleMs: 0 });
      }
      if (typeof opts.onTestSound === 'function') opts.onTestSound(sfxPatches[activeSfxId]);
    });
    containerEl.querySelector('#sfxWaveSel')?.addEventListener('change', (e) => {
      sSpec.waveform = e.target.value;
      emitChange('sfx', 'sfx_waveform_edit', { id: sSpec.id, waveform: sSpec.waveform });
    });
    containerEl.querySelector('#sfxStartHzInp')?.addEventListener('change', (e) => {
      sSpec.startFreqHz = clampN(e.target.value, 35, 6000, 180);
      emitChange('sfx', 'sfx_start_hz_edit', { id: sSpec.id, startFreqHz: sSpec.startFreqHz });
    });
    containerEl.querySelector('#sfxEndHzInp')?.addEventListener('change', (e) => {
      sSpec.endFreqHz = clampN(e.target.value, 35, 6000, 520);
      emitChange('sfx', 'sfx_end_hz_edit', { id: sSpec.id, endFreqHz: sSpec.endFreqHz });
    });
    containerEl.querySelector('#sfxFilterSel')?.addEventListener('change', (e) => {
      sSpec.filterType = e.target.value;
      emitChange('sfx', 'sfx_filter_edit', { id: sSpec.id, filterType: sSpec.filterType });
    });
    containerEl.querySelector('#sfxNoiseTypeSel')?.addEventListener('change', (e) => {
      sSpec.noiseType = e.target.value;
      emitChange('sfx', 'sfx_noise_type_edit', { id: sSpec.id, noiseType: sSpec.noiseType });
    });
    containerEl.querySelector('#sfxNoiseMixInp')?.addEventListener('input', (e) => {
      sSpec.noiseMix = clampN(e.target.value, 0, 1, 0.25);
      emitChange('sfx', 'sfx_noise_mix_edit', { id: sSpec.id, noiseMix: sSpec.noiseMix });
    });
    containerEl.querySelector('#sfxDurInp')?.addEventListener('change', (e) => {
      sSpec.durationSec = clampN(e.target.value, 0.05, 2.0, 0.32);
      emitChange('sfx', 'sfx_duration_edit', { id: sSpec.id, durationSec: sSpec.durationSec });
    });
    containerEl.querySelector('#sfxImpactChk')?.addEventListener('change', (e) => {
      sSpec.impactTransient = { ...(sSpec.impactTransient || {}), enabled: e.target.checked };
      emitChange('sfx', 'sfx_impact_toggle', { id: sSpec.id, enabled: e.target.checked });
    });

    containerEl.querySelector('#bgmMotifEnableChk')?.addEventListener('change', (e) => {
      bgmMotif.enabled = e.target.checked;
      emitChange('bgm', 'bgm_motif_toggle', { enabled: bgmMotif.enabled });
    });
    containerEl.querySelector('#bgmWaveSel')?.addEventListener('change', (e) => {
      bgmMotif.waveform = e.target.value;
      emitChange('bgm', 'bgm_motif_wave', { waveform: bgmMotif.waveform });
    });
    containerEl.querySelector('#bgmP2MultInp')?.addEventListener('change', (e) => {
      bgmMotif.phase2PitchMult = clampN(e.target.value, 0.75, 1.5, 1.12);
      emitChange('bgm', 'bgm_motif_p2_mult', { phase2PitchMult: bgmMotif.phase2PitchMult });
    });
    containerEl.querySelectorAll('[data-bgm-step]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const idx = Number(inp.dataset.bgmStep);
        if (idx >= 0 && idx < 8) {
          bgmMotif.steps[idx] = Math.round(clampN(e.target.value, 0, 1400, 0));
          emitChange('bgm', 'bgm_motif_step', { step: idx, hz: bgmMotif.steps[idx] });
        }
      });
    });
    containerEl.querySelector('#btnAuditionBgm')?.addEventListener('click', () => {
      if (opts.audioEngine) {
        opts.audioEngine.unlock?.();
        bgmMotif.steps.forEach((hz, i) => {
          if (hz > 0) {
            opts.audioEngine._scheduleTone?.(i * 0.14, hz, bgmMotif.waveform, 0.12, 0.18, opts.audioEngine.sfxGain);
          }
        });
      }
    });
  }

  render();

  return {
    setData({ customParticles, customSfx, customBgmMotif } = {}) {
      particles = createDefaultCustomParticles(customParticles);
      sfxPatches = createDefaultCustomSfx(customSfx);
      if (customBgmMotif && typeof customBgmMotif === 'object') {
        bgmMotif = {
          enabled: Boolean(customBgmMotif.enabled),
          bpm: clampN(customBgmMotif.bpm, 70, 210, 128),
          waveform: WAVEFORMS.includes(customBgmMotif.waveform) ? customBgmMotif.waveform : 'square',
          phase2PitchMult: clampN(customBgmMotif.phase2PitchMult, 0.75, 1.5, 1.122),
          steps: Array.isArray(customBgmMotif.steps) && customBgmMotif.steps.length === 8
            ? customBgmMotif.steps.map((h) => Math.round(clampN(h, 0, 1400, 0)))
            : [220, 0, 262, 294, 330, 0, 294, 247],
        };
      }
      if (!particles[activeParticleId]) activeParticleId = Object.keys(particles)[0];
      if (!sfxPatches[activeSfxId]) activeSfxId = Object.keys(sfxPatches)[0];
      render();
    },
    getParticles() { return structuredClone(particles); },
    getSfxPatches() { return structuredClone(sfxPatches); },
    getBgmMotif() { return structuredClone(bgmMotif); },
    triggerBurst(id) { return triggerPreviewBurst(id || activeParticleId); },
    playSfx(id) {
      const patch = sfxPatches[id] || sfxPatches[activeSfxId];
      if (opts.audioEngine && patch) {
        opts.audioEngine.unlock?.();
        return opts.audioEngine.playSynthPatch(patch, { priority: true, throttleMs: 0 });
      }
      return false;
    },
    dispose() {
      if (rafId != null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      rafId = null;
    },
  };
}
